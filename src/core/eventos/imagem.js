export function jpegUrl(bytes){
  let data='';
  for(let offset=0;offset<bytes.length;offset+=8192){
    data+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  }
  return 'data:image/jpeg;base64,'+btoa(data);
}
