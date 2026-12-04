import {readFileSync,writeFileSync} from 'node:fs';
const config=JSON.parse(readFileSync(new URL('../backend/firebase.json',import.meta.url)));
for (const service of ['auth','firestore','storage']) config.emulators[service].host=process.env.HANA_LAN_HOST;
writeFileSync(process.argv[2],JSON.stringify(config));
