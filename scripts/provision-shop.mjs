import { loadConfiguration } from '@atf-ts/core';
import { provisionExistingAccount, shopSettings } from '@atf-ts/shop';

const config = loadConfiguration();
const settings = shopSettings(config.root);
const status = await provisionExistingAccount(settings);
console.log(status === 'created' ? 'Synthetic Shop fixture created and verified.' : 'Existing synthetic Shop fixture verified.');
