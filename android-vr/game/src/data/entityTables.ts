// Presentation-independent record projection. The file name is the stable primary
// key; the Docker preflight validates every FK, duplicate and missing reference.
export function entityRecords<T>(modules:Record<string,unknown>):Record<string,T>{
 return Object.fromEntries(Object.entries(modules).map(([path,row])=>{
  const uid=path.slice(path.lastIndexOf('/')+1,-5);
  return [uid,row as T];
 }));
}
