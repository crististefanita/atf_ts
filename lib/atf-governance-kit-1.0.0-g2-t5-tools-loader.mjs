import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';

const fail=message=>{throw new Error('GOV-TOOLS: '+message);};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const relative=name=>typeof name==='string'&&name.length>0&&!/[\\:\x00-\x1f]/.test(name)&&!name.startsWith('/')&&name.split('/').every(part=>part&&part!=='.'&&part!=='..'&&!/[. ]$/.test(part)&&!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part));
const sha=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const crc=bytes=>{let value=0xffffffff;for(const byte of bytes){value^=byte;for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xedb88320:0);}return (value^0xffffffff)>>>0;};

function ordinary(root,relativeFile){
  if(!relative(relativeFile))fail('Use a normalized relative distribution path: '+relativeFile);
  const file=path.resolve(root,...relativeFile.split('/'));
  for(let current=file;current!==root;current=path.dirname(current))if(fs.existsSync(current)&&fs.lstatSync(current).isSymbolicLink())fail('Links cannot own tool files: '+relativeFile);
  if(!fs.existsSync(file)||!fs.lstatSync(file).isFile()||!fs.realpathSync(file).startsWith(root+path.sep))fail('Missing or escaping ordinary tool file: '+relativeFile);
  return file;
}

/** Read the deterministic stored-ZIP dialect emitted by the matching packer. */
export function readToolkitArchive(bytes){
  if(!Buffer.isBuffer(bytes)||bytes.length<22||bytes.length>64*1024*1024)fail('Invalid bounded toolkit ZIP');
  const end=bytes.length-22;
  if(bytes.readUInt32LE(end)!==0x06054b50||bytes.readUInt16LE(end+4)!==0||bytes.readUInt16LE(end+6)!==0||bytes.readUInt16LE(end+20)!==0)fail('Use one complete noncommented ZIP volume');
  const count=bytes.readUInt16LE(end+10),size=bytes.readUInt32LE(end+12),offset=bytes.readUInt32LE(end+16);
  if(!count||count!==bytes.readUInt16LE(end+8)||offset+size!==end)fail('Invalid central directory inventory');
  const files=new Map();let cursor=offset,localCursor=0,previous='';
  for(let index=0;index<count;index++){
    if(cursor+46>end||bytes.readUInt32LE(cursor)!==0x02014b50)fail('Invalid ZIP entry');
    const flags=bytes.readUInt16LE(cursor+8),method=bytes.readUInt16LE(cursor+10),checksum=bytes.readUInt32LE(cursor+16),compressed=bytes.readUInt32LE(cursor+20),length=bytes.readUInt32LE(cursor+24);
    const names=bytes.readUInt16LE(cursor+28),extras=bytes.readUInt16LE(cursor+30),comments=bytes.readUInt16LE(cursor+32),disk=bytes.readUInt16LE(cursor+34),attributes=bytes.readUInt32LE(cursor+38),local=bytes.readUInt32LE(cursor+42);
    if(cursor+46+names+extras+comments>end)fail('Truncated ZIP entry');
    const nameBytes=bytes.subarray(cursor+46,cursor+46+names),name=nameBytes.toString('utf8');
    if(!relative(name)||!Buffer.from(name).equals(nameBytes)||name<=previous||files.has(name))fail('ZIP names must be normalized, unique and sorted');
    if(flags!==0x800||method!==0||compressed!==length||extras||comments||disk||((attributes>>>16)&0xf000)!==0x8000)fail('Only plain UTF-8 regular stored files belong to toolkit ZIP');
    if(local!==localCursor||local+30>offset||bytes.readUInt32LE(local)!==0x04034b50)fail('ZIP local entries must exactly partition their declared bytes');
    const localName=bytes.readUInt16LE(local+26),localExtra=bytes.readUInt16LE(local+28),start=local+30+localName+localExtra;
    if(bytes.readUInt16LE(local+6)!==flags||bytes.readUInt16LE(local+8)!==method||bytes.readUInt32LE(local+14)!==checksum||bytes.readUInt32LE(local+18)!==length||bytes.readUInt32LE(local+22)!==length||localExtra||localName!==names||!bytes.subarray(local+30,local+30+localName).equals(nameBytes)||start+length>offset)fail('ZIP local/central declarations differ');
    const body=bytes.subarray(start,start+length);if(crc(body)!==checksum)fail('ZIP content checksum differs: '+name);
    files.set(name,body);previous=name;cursor+=46+names;localCursor=start+length;
  }
  if(cursor!==end||localCursor!==offset)fail('ZIP contains undeclared bytes');
  return files;
}

function admitManifest(files,descriptor){
  const raw=files.get('manifest.json');if(!raw||hash(raw)!==descriptor.manifestSha256)fail('Toolkit manifest differs from its pinned identity');
  let manifest;try{manifest=JSON.parse(raw.toString('utf8'));}catch{fail('Toolkit manifest is not JSON');}
  if(manifest.api!==1||manifest.version!==descriptor.version||manifest.nodeRequirement!==descriptor.nodeRequirement||manifest.qualifiedRuntime!==descriptor.qualifiedRuntime||!Array.isArray(manifest.files)||!manifest.files.length||!Array.isArray(manifest.entrypoints)||!manifest.entrypoints.length||!Array.isArray(manifest.assets))fail('Toolkit manifest schema or selected identity differs');
  const [major,minor,patch]=process.versions.node.split('.').map(Number);
  const required=/^>=(\d+)\.(\d+)\.(\d+) <(\d+)$/.exec(manifest.nodeRequirement);
  if(!required||major!==Number(required[1])||major>=Number(required[4])||minor<Number(required[2])||minor===Number(required[2])&&patch<Number(required[3]))fail('Node '+process.version+' is outside the declared qualified runtime boundary '+manifest.nodeRequirement);
  let previous='';
  for(const entry of manifest.files){
    if(!entry||!relative(entry.path)||entry.path==='manifest.json'||entry.path<=previous||!sha(entry.sha256)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0)fail('Toolkit manifest inventory must be nonempty, unique and sorted');
    const bytes=files.get(entry.path);if(!bytes||bytes.length!==entry.bytes||hash(bytes)!==entry.sha256)fail('Toolkit member differs: '+entry.path);previous=entry.path;
  }
  if(files.size!==manifest.files.length+1)fail('ZIP contains files outside the manifest');
  for(const field of ['entrypoints','assets'])if(new Set(manifest[field]).size!==manifest[field].length||manifest[field].some(name=>!relative(name)||!files.has(name)))fail('Unknown or repeated '+field+' inventory');
  if(manifest.entrypoints.some(name=>!name.endsWith('.mjs')))fail('Entrypoints must be named ESM modules');
  return manifest;
}

function inspectExtracted(root,files){
  const seen=new Set();
  const walk=(directory,prefix='')=>{for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
    const name=prefix+entry.name,file=path.join(directory,entry.name);
    if(entry.isSymbolicLink())fail('Extracted toolkit contains a link: '+name);
    if(entry.isDirectory()){
      if(![...files.keys()].some(key=>key.startsWith(name+'/')))fail('Extracted toolkit contains an extra directory: '+name);
      walk(file,name+'/');
    }else if(!entry.isFile()||!files.has(name)||!fs.readFileSync(file).equals(files.get(name)))fail('Extracted toolkit differs: '+name);
    else seen.add(name);
  }};
  walk(root);if(seen.size!==files.size)fail('Extracted toolkit is incomplete');
}

/** Distribution and extraction admission precede every executable ESM import. */
export async function loadToolkit({projectRoot,descriptor,profile}){
  if(!descriptor||descriptor.api!==1||!sha(descriptor.archiveSha256)||!sha(descriptor.manifestSha256)||!/^\d+\.\d+\.\d+-g\d+(?:-t[1-9]\d*)?$/.test(descriptor.version||''))fail('Supply the explicit pinned tools descriptor');
  const project=fs.realpathSync(projectRoot),archive=fs.readFileSync(ordinary(project,descriptor.archive));
  if(hash(archive)!==descriptor.archiveSha256)fail('Toolkit ZIP differs from its pinned identity');
  const files=readToolkitArchive(archive),manifest=admitManifest(files,descriptor);
  const directory=path.join(project,'target','govtools',descriptor.version,descriptor.archiveSha256);
  for(let current=directory;current!==project;current=path.dirname(current))if(fs.existsSync(current)&&fs.lstatSync(current).isSymbolicLink())fail('Extraction ancestors cannot be links');
  if(!fs.existsSync(directory)){
    fs.mkdirSync(path.dirname(directory),{recursive:true});
    const temporary=directory+'.tmp-'+process.pid+'-'+randomBytes(8).toString('hex');fs.mkdirSync(temporary);
    try{
      for(const [name,bytes]of files){const file=path.join(temporary,...name.split('/'));fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes,{flag:'wx'});}
      inspectExtracted(temporary,files);
      try{fs.renameSync(temporary,directory);}catch(error){if(!fs.existsSync(directory))throw error;fs.rmSync(temporary,{recursive:true});}
    }catch(error){if(fs.existsSync(temporary))fs.rmSync(temporary,{recursive:true});throw error;}
  }
  inspectExtracted(directory,files);
  const context=await import(pathToFileURL(path.join(directory,'runtime/context.mjs')).href);
  const bindings=new Map(),boundProfile={...profile,projectRoot:project,assetRoot:directory,knowledgeRoot:profile?.knowledgeRoot||directory};
  const load=async entry=>{
    if(!manifest.entrypoints.includes(entry))fail('Not a published tools entrypoint: '+entry);
    inspectExtracted(directory,files);
    if(!bindings.has(entry))bindings.set(entry,import(pathToFileURL(path.join(directory,...entry.split('/'))).href)
      .then(module=>context.bindToolModule(module,boundProfile)));
    return bindings.get(entry);
  };
  return Object.freeze({root:directory,manifest,load,async verifyFacade(entry,facade){
    const common=await load(entry),names=Object.keys(facade||{}).sort();
    if(!names.length||names.some(name=>!Object.hasOwn(common,name)||facade[name]!==common[name]))
      fail('GOV-TOOLS-DELEGATION: facade exports must be the actual admitted shared bindings: '+entry);
    return Object.freeze({status:'ADMITTED',entry,exports:Object.freeze(names)});
  }});
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [command,location,self,githubOwner]=process.argv.slice(2);
  if(!location||!['project-documents','test-matrix'].includes(command)||command==='project-documents'&&(!self||!githubOwner))
    fail('Usage: <loader> <project-documents|test-matrix> <root> [repository GitHub-owner]');
  const projectRoot=fs.realpathSync(location);
  const descriptor=JSON.parse(fs.readFileSync(ordinary(projectRoot,'config/atf-documentation-tools.json'),'utf8'));
  if(!sha(descriptor.loaderSha256)||hash(fs.readFileSync(ordinary(projectRoot,descriptor.loader)))!==descriptor.loaderSha256
    ||fs.realpathSync(process.argv[1])!==ordinary(projectRoot,descriptor.loader))fail('Toolkit loader differs from its pinned identity');
  const toolkit=await loadToolkit({projectRoot,descriptor,profile:{}});
  if(command==='test-matrix'){
    const {qualifyNativeMatrix}=await toolkit.load('tools/governance/test-level-matrix.mjs');
    const {modules}=qualifyNativeMatrix(projectRoot);
    console.log(JSON.stringify({modules},null,2));
  }else{
    const {checkProjectDocumentation}=await toolkit.load('tools/governance/project-references.mjs');
    const result=checkProjectDocumentation(projectRoot,{self,githubOwner});
    console.log(JSON.stringify(result,null,2));
    if(result.findings.length)process.exitCode=1;
  }
}
