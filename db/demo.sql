INSERT INTO batata.organizations (slug,name) VALUES ('estudio','Estúdio BatataCore'), ('coletivo','Coletivo Local') ON CONFLICT DO NOTHING;
INSERT INTO batata.events (org_id,title,category,starts_at,duration,venue,city,capacity,description,media,certificate,sample)
SELECT o.id,s.title,s.category,((now() at time zone 'America/Sao_Paulo')::date+s.days+s.at_time) at time zone 'America/Sao_Paulo',
  s.duration,s.venue,s.city,s.capacity,s.description,s.media,true,true
FROM (VALUES
 ('estudio','Conexão Criativa','Palestra',12,'19:00'::time,120,'Teatro Central','Ipatinga, MG',120,'Três profissionais mostram como uma ideia saiu do caderno e chegou ao palco. Na segunda parte, a plateia participa de uma conversa sobre decisões, erros e processos de criação.','conexao'),
 ('coletivo','Design na Prática','Oficina',18,'14:00'::time,180,'Ateliê Horizonte','Belo Horizonte, MG',30,'Crie seu primeiro cartaz com serigrafia. Você vai combinar cores, montar uma composição e levar para casa uma impressão. Os materiais da oficina estão incluídos.','design'),
 ('estudio','Café com Código','Encontro',25,'09:30'::time,150,'Café do Parque','Ipatinga, MG',48,'Uma manhã de programação em dupla para quem está começando. Traga seu notebook e participe da construção de um pequeno projeto para a comunidade.','cafe')
) AS s(slug,title,category,days,at_time,duration,venue,city,capacity,description,media)
JOIN batata.organizations o ON o.slug=s.slug
WHERE NOT EXISTS (SELECT 1 FROM batata.events WHERE sample AND media=s.media);
