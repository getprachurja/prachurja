"""Rebuild the field-reference snapshot from exact GBIF and GloBI matches."""
import concurrent.futures, json, pathlib, requests

root = pathlib.Path(__file__).resolve().parents[1]
read = lambda name: json.loads((root / 'data' / name).read_text(encoding='utf-8'))
photos = {p['sku']: p for p in read('restoration-photo-sources.json')}
languages = {'hin':'Hindi','mar':'Marathi','tam':'Tamil','tel':'Telugu','ben':'Bengali','mal':'Malayalam','guj':'Gujarati','kan':'Kannada','san':'Sanskrit','asm':'Assamese','ori':'Odia','pan':'Punjabi','eng':'English'}
def get(url, **params):
    r = requests.get(url, params=params, timeout=18)
    r.raise_for_status()
    return r.json()
def profile(p):
    name = p['botanicalName']
    result = {'names':{}, 'wildlife':{}}
    accepted = photos[p['sku']].get('identifiedAs') or name
    for n in dict.fromkeys([name, accepted]):
        try:
            g = get('https://api.gbif.org/v1/species/match',name=n,kingdom='Plantae')
            if g.get('matchType') != 'EXACT' or g.get('rank') != 'SPECIES': continue
            key = g.get('acceptedUsageKey',g['usageKey'])
            accepted = g.get('species') or n
            result.update(family=g.get('family'), accepted=accepted, gbif=key)
            for row in get(f'https://api.gbif.org/v1/species/{key}/vernacularNames',limit=300)['results']:
                lang = languages.get(row.get('language'))
                if lang and row.get('vernacularName'): result['names'].setdefault(lang,row['vernacularName'])
            break
        except requests.RequestException: continue
    try:
        args = dict(targetTaxon=accepted, fields='source_taxon_name,source_taxon_path,interaction_type,target_taxon_name',limit=500)
        url = 'https://api.globalbioticinteractions.org/interaction'
        result['recordsUrl'] = requests.Request('GET',url,params=args).prepare().url
        for animal,path,role,target in get(url,**args)['data']:
            if not animal or not path or target not in (name,accepted): continue
            taxa = set(path.split(' | '))
            group = ('Birds' if 'Aves' in taxa else 'Butterflies' if taxa & {'Papilionoidea','Papilionidae','Nymphalidae','Pieridae','Lycaenidae','Hesperiidae','Riodinidae'} else 'Bees' if taxa & {'Apidae','Andrenidae','Colletidae','Halictidae','Megachilidae','Melittidae'} else 'Other insects' if 'Insecta' in taxa else None)
            if group:
                rows = result['wildlife'].setdefault(group,[])
                pair = [animal,role]
                if len(rows)<4 and pair not in rows: rows.append(pair)
    except requests.RequestException: pass
    return p['sku'],result
if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        profiles=dict(pool.map(profile,read('restoration-plants.json')))
    if sum(bool(p.get('family')) for p in profiles.values()) < 100: raise RuntimeError('Taxonomy coverage too low; retaining prior snapshot.')
    (root/'data'/'restoration-profiles.json').write_text(json.dumps(profiles,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
