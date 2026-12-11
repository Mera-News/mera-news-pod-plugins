// The request for a free Mera News key: a copy of mera.news's own form client, trimmed to the key form.
// No cookies or credentials. An ALTCHA proof of work is solved per submit, because a challenge is single use.
const BASE = 'https://auth.mera.news/site/v1';

// 'network' also covers a CORS refusal: the page then shows a plain link to mera.news instead.
export type KeyRequestResult = 'ok' | 'error' | 'network';

export const KEY_PAGE = 'https://mera.news/en/api-key';

export interface KeyRequest {
  email: string;
  country: string;
  industry: string;
  use: string;
  countryOther?: string;
  industryOther?: string;
  useOther?: string;
}

/** The server answers a bad, expired or reused proof with 400 {"error":"challenge"}; a field refusal is 400 {"error":"invalid"}. */
export async function requestKey(body: KeyRequest): Promise<KeyRequestResult> {
  try {
    // One retry with a fresh challenge when the server refused the first, never a loop.
    for (let attempt = 0; ; attempt++) {
      const challengeRes = await fetch(`${BASE}/challenge`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (!challengeRes.ok) return 'network';
      const challenge = await challengeRes.json();
      // Dynamic: the solver only loads once someone submits.
      const [{ solveChallenge }, { deriveKey }] = await Promise.all([import('altcha-lib'), import('altcha-lib/algorithms/web/pbkdf2')]);
      const solution = await solveChallenge({ challenge, deriveKey, timeout: 30_000 });
      if (!solution) return 'error';
      const res = await fetch(`${BASE}/forms/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({ ...body, altcha: { challenge, solution: { counter: solution.counter, derivedKey: solution.derivedKey } } }),
      });
      if (res.ok) return 'ok';
      if (attempt === 0 && res.status === 400 && ((await res.json().catch(() => null)) as { error?: unknown } | null)?.error === 'challenge') continue;
      return 'error';
    }
  } catch {
    return 'network';
  }
}

// ISO 3166-1 alpha-3 then alpha-2, packed as five-letter words (copied from the mera.news site).
const PACKED =
  'ABWAW AFGAF AGOAO AIAAI ALAAX ALBAL ANDAD AREAE ARGAR ARMAM ASMAS ATAAQ ATFTF ATGAG AUSAU AUTAT AZEAZ BDIBI BELBE BENBJ BESBQ BFABF BGDBD BGRBG BHRBH BHSBS BIHBA BLMBL BLRBY BLZBZ BMUBM BOLBO BRABR BRBBB BRNBN BTNBT BVTBV BWABW CAFCF CANCA CCKCC CHECH CHLCL CHNCN CIVCI CMRCM CODCD COGCG COKCK COLCO COMKM CPVCV CRICR CUBCU CUWCW CXRCX CYMKY CYPCY CZECZ DEUDE DJIDJ DMADM DNKDK DOMDO DZADZ ECUEC EGYEG ERIER ESHEH ESPES ESTEE ETHET FINFI FJIFJ FLKFK FRAFR FROFO FSMFM GABGA GBRGB GEOGE GGYGG GHAGH GIBGI GINGN GLPGP GMBGM GNBGW GNQGQ GRCGR GRDGD GRLGL GTMGT GUFGF GUMGU GUYGY HKGHK HMDHM HNDHN HRVHR HTIHT HUNHU IDNID IMNIM INDIN IOTIO IRLIE IRNIR IRQIQ ISLIS ISRIL ITAIT JAMJM JEYJE JORJO JPNJP KAZKZ KENKE KGZKG KHMKH KIRKI KNAKN KORKR KWTKW LAOLA LBNLB LBRLR LBYLY LCALC LIELI LKALK LSOLS LTULT LUXLU LVALV MACMO MAFMF MARMA MCOMC MDAMD MDGMG MDVMV MEXMX MHLMH MKDMK MLIML MLTMT MMRMM MNEME MNGMN MNPMP MOZMZ MRTMR MSRMS MTQMQ MUSMU MWIMW MYSMY MYTYT NAMNA NCLNC NERNE NFKNF NGANG NICNI NIUNU NLDNL NORNO NPLNP NRUNR NZLNZ OMNOM PAKPK PANPA PCNPN PERPE PHLPH PLWPW PNGPG POLPL PRIPR PRKKP PRTPT PRYPY PSEPS PYFPF QATQA REURE ROURO RUSRU RWARW SAUSA SDNSD SENSN SGPSG SGSGS SHNSH SJMSJ SLBSB SLESL SLVSV SMRSM SOMSO SPMPM SRBRS SSDSS STPST SURSR SVKSK SVNSI SWESE SWZSZ SXMSX SYCSC SYRSY TCATC TCDTD TGOTG THATH TJKTJ TKLTK TKMTM TLSTL TONTO TTOTT TUNTN TURTR TUVTV TWNTW TZATZ UGAUG UKRUA UMIUM URYUY USAUS UZBUZ VATVA VCTVC VENVE VGBVG VIRVI VNMVN VUTVU WLFWF WSMWS XKKXK XKXXK YEMYE ZAFZA ZMBZM ZWEZW';
const ALPHA3_TO_ALPHA2 = new Map(PACKED.split(' ').map((w) => [w.slice(0, 3), w.slice(3)] as const));

/** Every alpha-2 code the table knows, for the country picker. */
export const ALPHA2_CODES: readonly string[] = [...new Set(ALPHA3_TO_ALPHA2.values())];

let regions: Intl.DisplayNames | null | undefined;
/** A country's name from its alpha-2 code, or the code when the browser cannot name it. */
export function regionName(alpha2: string): string {
  if (regions === undefined) {
    try {
      regions = new Intl.DisplayNames(['en'], { type: 'region' });
    } catch {
      regions = null;
    }
  }
  try {
    return regions?.of(alpha2) ?? alpha2;
  } catch {
    return alpha2;
  }
}

/** A country's name from its alpha-3 code (a starter set's code), or the code. */
export const countryNameFor3 = (alpha3: string) => (ALPHA3_TO_ALPHA2.has(alpha3) ? regionName(ALPHA3_TO_ALPHA2.get(alpha3)!) : alpha3);
