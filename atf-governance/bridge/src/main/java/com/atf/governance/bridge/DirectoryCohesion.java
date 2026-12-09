package com.atf.governance.bridge;

import atf.governance.evidence.CanonicalFiles;
import atf.governance.packages.PackageCohesionRules;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/** Projects the owned TypeScript and Markdown paths into the shared member budget. */
final class DirectoryCohesion {
    private static final int LIMIT = 8;
    private static final Set<String> GENERATED = Set.of(".git", "artifacts", "dist", "node_modules", "target");

    private DirectoryCohesion() { }

    static List<MarkdownLinkAudit.Finding> inspect(Path root, List<String> sourceRoots, List<String> documents) throws IOException {
        var sourceGroups = new TreeMap<String, Set<String>>();
        for (String relative : sourceRoots) {
            if (!CanonicalFiles.validRelative(relative)) throw new IOException("GOV-COHESION: invalid source directory " + relative);
            Path directory = root.resolve(relative);
            if (!Files.isDirectory(directory) || !directory.toRealPath().equals(directory)) {
                throw new IOException("GOV-COHESION: restore owned TypeScript source directory " + relative);
            }
            for (var entry : CanonicalFiles.inventory(directory, GENERATED)) {
                if (entry.escaped()) throw new IOException("GOV-COHESION: source escapes its owner " + entry.path());
                if (!entry.directory() && entry.path().getFileName().toString().endsWith(".ts")) {
                    String parent = root.relativize(entry.path().getParent()).toString().replace('\\', '/');
                    add(sourceGroups, parent, entry.path().getFileName().toString());
                }
            }
        }
        if (sourceGroups.isEmpty()) throw new IOException("GOV-COHESION: authored TypeScript inventory is empty");

        var documentation = new TreeMap<String, Set<String>>();
        for (String document : documents) {
            if (!document.startsWith("docs/")) continue;
            Path file = Path.of(document);
            Path group = file.getParent();
            add(documentation, portable(group), file.getFileName().toString());
            while (group.getParent() != null) {
                add(documentation, portable(group.getParent()), group.getFileName().toString() + "/");
                group = group.getParent();
            }
        }
        var findings = new ArrayList<MarkdownLinkAudit.Finding>();
        addBudgetFindings(sourceGroups, "GOV-COHESION", findings);
        addBudgetFindings(documentation, "DOC-DIRECTORY-SIZE", findings);
        documentation.forEach((group, entries) -> {
            if (!entries.contains("README.md")) {
                findings.add(new MarkdownLinkAudit.Finding("DOC-DIRECTORY-INDEX", group,
                        "No README.md in the maintained navigation group.", "Add an index for the guides and child groups."));
            }
        });
        return List.copyOf(findings);
    }

    private static void addBudgetFindings(Map<String, Set<String>> groups, String rule, List<MarkdownLinkAudit.Finding> findings) {
        for (var finding : PackageCohesionRules.check(groups, LIMIT, Map.of())) {
            findings.add(new MarkdownLinkAudit.Finding(rule, finding.scope(),
                    finding.files().size() + " entries, maximum " + LIMIT + ": " + finding.files(),
                    "Split the group by responsibility and verify the resulting route or imports."));
        }
    }

    private static void add(Map<String, Set<String>> groups, String group, String member) {
        groups.computeIfAbsent(group, ignored -> new TreeSet<>()).add(member);
    }

    private static String portable(Path path) {
        return path.toString().replace('\\', '/');
    }
}
