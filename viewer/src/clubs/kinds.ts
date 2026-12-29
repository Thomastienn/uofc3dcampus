// What a club is about, told from the words of its name alone, so a new club needs no change here. A name that does not say is under
// no kind: the clubs' panel has it in its whole list only. Pure.

/** is: the first kind whose words a name has gets it. A faith goes before all: the Muslim students in science are there. Culture goes
 *  late, as "Black" or "South Asian" is also who a health club is for. */
const RULES = [
  ["faith", /christ(?!opher)|bhakti|catholic|orthodox|muslim|islam|qur'?an|jafari|hindu|sanatan|sikh|jewish|hillel|buddh|bible|chapl?ain|ministry|(?<!stem )fellowship/i],
  ["health", /health|medic|medlife|dental|smile|nurse|doctor|lung|cancer|heart|stroke|concussion|geriatric|palliative|autism|neurodiver|adhd|anxiety|disorder|disab|sleep|wellness|optometry|neonatal|hemoglob|blood|breathe|grief|\bmental|early care|wear red|alzheimer|\bcare pathways/i],
  ["culture", /\b(afghan|afric\w*|caribbean|arab|asia\w*|chinese|taiwan\w*|hong kong|japan\w*|korean?|malay\w*|singapor\w*|filipino|anakbayan|egypt\w*|ethiopia\w*|eritrea\w*|ghana\w*|nigeria\w*|sudan\w*|gujarati|punjabi|tamil|pakistan\w*|persian|thai|turkish|ukrain\w*|vietnam\w*|latin|cultur\w*)\b/i],
  ["sports", /\bsports?\b|bouldering|martial|sparring|kicks|\brun(ning)?\b|table tennis|tennis|badminton|pickleball|fencing|sailing|\bski\b|bike|triclub|outdoor|wander|yoga|recreation|firearms|motion society/i],
  ["arts", /music|guitar|piano|jazz|danc|swing|soundstage|improv|photograph|pottery|creative writing|poetry|fashion|cosmetic|henna|\bart (atlas|hub)|stem art|fibre|crochet|jewelry|craft|magazine|nutv|cjsw|gauntlet|reel /i],
  ["hobbies", /game|gaming|esports|chess|mahjong|dungeons|trivia|anime|formula 1|aquarist|astronomy network|cheese|vegan|baking|clasha|trading card|readers|booked|origami|toastmasters|girls love|motorsport/i],
  ["causes", /advoca|amnesty|charity|without (borders|walls)|humanit|unicef|war child|habitat|kitchen|relief|relay|justice|politic(s|al review)|liberals|democrats|israel|palestine|direct action|anti-racism|nato|united nations|queer|equalit|conservation|wildlife|kiwanis|rotaract|enactus|foster|children|buddies|kindness|for a cause|global development|volunt|voulent|mustard seed|birthday wishes|pride|girl up|access-to|sign lang/i],
  ["studies", /stud(ents|ent's)'? (association|society)|undergraduate|engineer|science|scientist|biolog|bioinform|biomech|chemis|physics|astronomy|math|statist|actuarial|econom|genetic|geosci|archaeolog|kula ring|linguist|philosoph|psycholog|sociolog|kinesiolog|law\b|legal|moot|debate|engl club|veterinary|nuclear|machine learning|artificial intelligence|\bai\b|herai|cyber|robo|uav|aerospace|solar car|software|code|colorstack|tech|aws|stem|user experience|business|marketing|investment|real estate|human resources|leadership|scholar|research|haskayne|schulich|werklund|women in/i],
] as const;
export type Kind = (typeof RULES)[number][0];

export const isKind = (k?: string): k is Kind => RULES.some(([x]) => x === k);
export const kindOf = (name: string): Kind | undefined => RULES.find(([, is]) => is.test(name))?.[0];
