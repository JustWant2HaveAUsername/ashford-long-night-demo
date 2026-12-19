import {readFile,writeFile} from 'node:fs/promises';
const sdk='node_modules/@supabase/supabase-js/';
const code=await readFile(sdk+'dist/umd/supabase.js','utf8');
const license=await readFile(sdk+'LICENSE','utf8');
await writeFile('dist/supabase.js','/*\n'+license+'\n*/\n'+code+'\n');
