import {spawnSync} from 'node:child_process';
export function findPhp() {
  const candidates=[process.env.PHP_BINARY,'php'].filter(Boolean);
  for(const binary of candidates){
    const result=spawnSync(binary,['-v'],{encoding:'utf8',windowsHide:true,timeout:5000});
    const version=/^PHP (\d+)\.(\d+)/m.exec(result.stdout||'');
    if(result.status===0&&version&&(Number(version[1])>8||(Number(version[1])===8&&Number(version[2])>=2)))return binary;
  }
  return null;
}
