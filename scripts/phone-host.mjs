import {networkInterfaces} from 'node:os';
import {isIPv4} from 'node:net';
import {execFileSync} from 'node:child_process';
function wifiAddress(){
  if(process.env.HANA_LAN_HOST)return process.env.HANA_LAN_HOST;
  if(process.platform==='darwin'){
    for(const iface of ['en0','en1']){
      try{const ip=execFileSync('/usr/sbin/ipconfig',['getifaddr',iface],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();if(isIPv4(ip))return ip;}catch{}
    }
  }
  const addresses=Object.entries(networkInterfaces()).filter(([name])=>!/^(docker|veth|utun|vbox|bridge|tun)/.test(name));
  for(const [,items] of addresses){const iface=items?.find(row=>row.family==='IPv4'&&!row.internal);if(iface)return iface.address;}
}
try{const ip=wifiAddress();if(!ip||!isIPv4(ip))throw new Error();console.log(ip);}
catch{console.error('Connect your Mac and phone to the same Wi-Fi, or set HANA_LAN_HOST to the Mac’s Wi-Fi IPv4 address.');process.exitCode=1;}
