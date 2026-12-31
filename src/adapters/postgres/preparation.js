export function preparation(one,rows){
  const summary='id,revision,details,checks,rehearsed_at,updated_at,archived,event_id';
  const org='(SELECT id FROM batata.organizations WHERE slug=$1)';
  return {
    template:(slug,id)=>one(`SELECT jsonb_build_object('title',title,'category',category,'duration',duration,
      'city',city,'venue',venue,'capacity',capacity,'description',description,'certificate',certificate,
      'cover',cover,'page',page,'theme',theme,'ticket_types',ticket_types) AS details,banner FROM batata.events
      WHERE org_id=${org} AND id=$2`,slug,id),
    drafts:slug=>rows(`SELECT ${summary},banner IS NOT NULL AS has_banner
      FROM batata.drafts WHERE org_id=${org} ORDER BY archived,updated_at DESC`,slug),
    draft:(slug,id,lock=false)=>one(`SELECT ${summary},banner FROM batata.drafts
      WHERE org_id=${org} AND id=$2${lock?' FOR UPDATE':''}`,slug,id),
    addDraft:(slug,details,banner)=>one(`INSERT INTO batata.drafts(org_id,details,banner)
      SELECT id,$2::jsonb,$3 FROM batata.organizations WHERE slug=$1 RETURNING ${summary}`,slug,JSON.stringify(details),banner??null),
    saveDraft:(slug,id,revision,data)=>one(`UPDATE batata.drafts SET details=$4::jsonb,banner=$5,checks=$6::jsonb,
      rehearsed_at=$7,archived=$8,event_id=$9,updated_at=now(),revision=revision+1 WHERE org_id=${org} AND id=$2
      AND revision=$3 AND event_id IS NULL RETURNING ${summary}`,slug,id,revision,JSON.stringify(data.details),data.banner,
      JSON.stringify(data.checks),data.rehearsed_at,data.archived,data.event_id),
    interviews:slug=>rows(`SELECT id,revision,details,created_at,updated_at FROM batata.interviews
      WHERE org_id=${org} ORDER BY updated_at DESC`,slug),
    interview:(slug,id,revision,data)=>id?
      one(`UPDATE batata.interviews SET details=$4::jsonb,revision=revision+1,updated_at=now()
        WHERE org_id=${org} AND id=$2 AND revision=$3 RETURNING id,revision`,slug,id,revision,JSON.stringify(data)):
      one(`INSERT INTO batata.interviews(org_id,details) SELECT id,$2::jsonb FROM batata.organizations
        WHERE slug=$1 RETURNING id,revision`,slug,JSON.stringify(data))
  };
}
