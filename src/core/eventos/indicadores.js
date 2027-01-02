export function sums(rows,capacity){
  const booked=rows.filter(r=>r.state==='confirmed');
  const ratings=booked.filter(r=>r.score);
  return {capacity,confirmed:booked.length,present:booked.filter(p=>p.checked_at).length,
    pending:rows.filter(p=>p.state==='pending').length,waiting:rows.filter(p=>p.state==='waiting').length,
    cancelled:rows.filter(p=>p.state==='cancelled').length,total:booked.reduce((n,r)=>n+r.cents,0),
    average:ratings.length?(ratings.reduce((n,p)=>n+p.score,0)/ratings.length).toFixed(1).replace('.',','):'—'};
}
