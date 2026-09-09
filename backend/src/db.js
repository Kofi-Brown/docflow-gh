import fs from "fs";import path from "path";import {fileURLToPath} from "url";
const f=path.join(path.dirname(fileURLToPath(import.meta.url)),"../data.json");
if(!fs.existsSync(f))fs.writeFileSync(f,JSON.stringify({users:[],documents:[],nextUserId:1,nextDocumentId:1},null,2));
export const readDb=()=>JSON.parse(fs.readFileSync(f,"utf8"));export const writeDb=db=>fs.writeFileSync(f,JSON.stringify(db,null,2));