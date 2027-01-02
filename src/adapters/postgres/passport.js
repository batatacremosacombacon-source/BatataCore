export function passportStore(one,rows){
  return {
    profileList:email=>rows(`SELECT id,nickname,color,outfit,revision FROM batata.private_profiles
      WHERE owner_email=$1 ORDER BY created_at DESC,id`,email),
    createProfile:(email,nickname)=>one(`INSERT INTO batata.private_profiles(owner_email,nickname)
      VALUES($1,$2) RETURNING id,nickname,color,outfit,revision`,email,nickname),
    profile:(email,id,write=false)=>one(`SELECT id,nickname,color,outfit,revision FROM batata.private_profiles
      WHERE owner_email=$1 AND id=$2 ${write?'FOR UPDATE':'FOR SHARE'}`,email,id),
    profileTrips:(email,id)=>rows(`SELECT r.id,r.closed,p.id::text AS ref,p.ticket,p.name,p.state,p.ticket_type,p.days,p.checked_at,
      p.keepsake,p.photo IS NOT NULL AS has_photo,r.details->>'title' AS title,r.details->>'city' AS city,
      r.details->>'starts_at' AS starts_at,coalesce(r.presentation->>'cover',r.details->>'cover') AS cover,r.details->>'category' AS category,
      (r.details->>'certificate')::boolean AS certificate,r.details->'page'->>'festival' AS festival
      FROM batata.private_passes p JOIN batata.private_rooms r ON r.id=p.room_id
      WHERE r.owner_email=$1 AND p.passport_id=$2 ORDER BY r.details->>'starts_at' DESC,p.id DESC`,email,id),
    linkable:(email,ref)=>one(`SELECT p.room_id,p.state,p.passport_id FROM batata.private_passes p
      JOIN batata.private_rooms r ON r.id=p.room_id WHERE r.owner_email=$1 AND p.id=$2 FOR UPDATE OF p`,email,ref),
    setPassport:(ref,id)=>one('UPDATE batata.private_passes SET passport_id=$2 WHERE id=$1 RETURNING id',ref,id),
    touchProfile:(id,v)=>one(`UPDATE batata.private_profiles SET revision=revision+1,nickname=$2,color=$3,outfit=$4
      WHERE id=$1 RETURNING revision`,id,v.nickname,v.color,v.outfit),
    saveMemory:(id,ref,note,photo)=>one(`UPDATE batata.private_passes SET keepsake=$3,
      photo=CASE WHEN $4 THEN $5::bytea ELSE photo END WHERE passport_id=$1 AND id=$2 AND checked_at IS NOT NULL
      AND state='confirmed' RETURNING id`,id,ref,note,photo!==undefined,photo??null),
    readMemory:(email,id,ref)=>one(`SELECT p.photo FROM batata.private_passes p
      JOIN batata.private_rooms r ON r.id=p.room_id JOIN batata.private_profiles f ON f.id=p.passport_id
      WHERE r.owner_email=$1 AND f.owner_email=$1 AND p.passport_id=$2 AND p.id=$3 AND p.checked_at IS NOT NULL
      AND p.state='confirmed'`,email,id,ref)
  };
}
