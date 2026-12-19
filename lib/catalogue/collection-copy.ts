/*
  Written copy for the collection pages (/shop/<category> and /shop/<category>/<group>).

  Everything else on those pages — how many listings, which manufacturers, which strengths, the
  price range, the comparison table, the questions — is computed from the catalogue, so it stays
  true as stock changes. This file holds only what cannot be computed: what each compound IS.

  The rules the journal's editorial policy sets apply here too, and they are why the entries are
  short: what the substance is, the form it comes in, and its regulatory status where that is a
  plain fact. No dosing, no protocols, no claims about effects. A shop page is the last place a
  reader should find either.

  Keys are the URL segments from lib/catalogue/paths.ts. A group with no entry still gets a page;
  it just opens on the computed facts instead of a description.
*/

export type ArticleSlug =
  | 'how-to-read-a-certificate-of-analysis'
  | 'how-to-spot-counterfeit-steroids'
  | 'hplc-mass-spectrometry-lab-testing-explained'
  | 'are-sarms-legal-fda-wada-tga'
  | 'anabolic-steroids-law-us-uk-canada-australia'
  | 'anabolic-steroid-health-risks'
  | 'testosterone-enanthate-for-sale-buying-guide'
  | 'nandrolone-decanoate-deca-npp-guide'
  | 'trenbolone-acetate-enanthate-parabolan-guide'
  | 'hgh-kits-vials-pens-iu-explained'
  | 'is-hgh-legal-us-uk-canada'
  | 'winstrol-stanozolol-tablets-injectable-guide'
  | 'anavar-oxandrolone-guide'
  | 'testosterone-cypionate-vs-enanthate-vs-propionate'
  | 'turinabol-oral-turinabol-guide'
  | 'anadrol-oxymetholone-guide'
  | 'primobolan-methenolone-acetate-enanthate-guide'
  | 'boldenone-undecylenate-equipoise-guide'
  | 'bpc-157-peptides-fda-hhs-wada-2026'
  | 'testosterone-therapy-fda-label-changes-2026';

export type CategoryCopy = {
  /** The heading and the start of the <title>: the phrase a person would search. */
  heading: string;
  /** One or two paragraphs. Plain text. */
  intro: string[];
  /** Journal articles that bear on everything in the category, most relevant first. */
  articles: ArticleSlug[];
  /**
   * Controlled in the US, UK, Canada and Australia. On the steroid categories this adds the
   * legal-position question, folded, to the FAQ; elsewhere it no longer adds anything (the
   * "Do you need a prescription?" question came off the shop pages in November 2026).
   */
  prescription?: boolean;
  /**
   * The route of administration, put in front of a compound's name in its page title and heading
   * ("Oral Winstrol (Stanozolol)"). People search "winstrol oral" and "oral winstrol", and the
   * same compound often has a page in both categories, which this word tells apart.
   */
  qualifier?: string;
};

export const CATEGORY_COPY: Record<string, CategoryCopy> = {
  injectables: {
    heading: 'Injectable steroids',
    intro: [
      'Anabolic–androgenic steroids for injection, in multi-dose vials and single-use ampoules: testosterone in its common esters, nandrolone, trenbolone, boldenone, drostanolone, methenolone, and blends of several esters in one vial.',
      'Listings are grouped by compound, so every manufacturer’s version of the same substance sits side by side with its strength and container as printed on the product.',
    ],
    articles: ['how-to-spot-counterfeit-steroids', 'how-to-read-a-certificate-of-analysis', 'anabolic-steroids-law-us-uk-canada-australia', 'anabolic-steroid-health-risks'],
    prescription: true,
    qualifier: 'Injectable',
  },
  orals: {
    heading: 'Oral steroids',
    intro: [
      'Anabolic steroids in tablet and capsule form: methandienone (Dianabol), oxandrolone (Anavar), stanozolol (Winstrol), oxymetholone (Anadrol), Turinabol, fluoxymesterone, methenolone acetate, methasterone (Superdrol) and methyltestosterone.',
      'Each compound has its own page listing every manufacturer’s version, with the strength per tablet and the pack size.',
    ],
    articles: ['how-to-spot-counterfeit-steroids', 'anabolic-steroid-health-risks', 'anabolic-steroids-law-us-uk-canada-australia', 'how-to-read-a-certificate-of-analysis'],
    prescription: true,
    qualifier: 'Oral',
  },
  'post-cycle': {
    heading: 'Post-cycle and estrogen control',
    intro: [
      'Aromatase inhibitors (anastrozole, letrozole, exemestane), selective estrogen receptor modulators (clomiphene, enclomiphene, tamoxifen, raloxifene), mesterolone, cabergoline, hCG, and 5-alpha-reductase inhibitors.',
      'They are listed by active ingredient, so different manufacturers’ versions of the same drug can be compared directly.',
    ],
    articles: ['how-to-spot-counterfeit-steroids', 'how-to-read-a-certificate-of-analysis', 'anabolic-steroids-law-us-uk-canada-australia'],
    prescription: true,
  },
  peptides: {
    heading: 'Peptides, SARMs and growth hormone',
    intro: [
      'Peptides, including the GLP-1 drugs semaglutide, tirzepatide and retatrutide, selective androgen receptor modulators (SARMs) and somatropin, the recombinant form of human growth hormone.',
      'No SARM is an approved medicine in any country, and most of the peptides listed here are not either. Our guide to the legal status of SARMs sets out where each regulator stands.',
    ],
    articles: ['are-sarms-legal-fda-wada-tga', 'hplc-mass-spectrometry-lab-testing-explained', 'how-to-read-a-certificate-of-analysis'],
  },
  'fat-burners': {
    heading: 'Fat burners',
    intro: [
      'Clenbuterol, the thyroid hormones liothyronine (T3) and levothyroxine (T4), and sibutramine, grouped by compound.',
    ],
    articles: ['how-to-spot-counterfeit-steroids', 'how-to-read-a-certificate-of-analysis'],
  },
  'sexual-health': {
    heading: 'Sexual health',
    intro: ['Sexual health medicines from the manufacturers in this catalogue, with each product’s strength and pack as printed on it.'],
    articles: ['how-to-spot-counterfeit-steroids', 'how-to-read-a-certificate-of-analysis'],
  },
  'skin-health': {
    heading: 'Skin health',
    intro: ['Skin health products from the manufacturers in this catalogue.'],
    articles: ['how-to-read-a-certificate-of-analysis'],
  },
  'immune-boosters': {
    heading: 'Immune support',
    intro: ['Immune support products from the manufacturers in this catalogue.'],
    articles: ['how-to-read-a-certificate-of-analysis'],
  },
  'syringes-needles': {
    heading: 'Syringes and needles',
    intro: ['Sterile, single-use syringes and needles.'],
    articles: [],
  },
};

/*
  The journal's guides to one compound, keyed like GROUP_COPY. A compound page lists its own guide
  first under "Before you buy", then the category's articles. Without this the guides written for
  a compound were linked from no shop page at all, only from the journal.
*/
export const GROUP_ARTICLES: Record<string, ArticleSlug[]> = {
  'injectables/nandrolone': ['nandrolone-decanoate-deca-npp-guide'],
  'injectables/trenbolone': ['trenbolone-acetate-enanthate-parabolan-guide'],
  'injectables/testosterone-enanthate': ['testosterone-enanthate-for-sale-buying-guide', 'testosterone-cypionate-vs-enanthate-vs-propionate', 'testosterone-therapy-fda-label-changes-2026'],
  'injectables/testosterone-cypionate': ['testosterone-cypionate-vs-enanthate-vs-propionate', 'testosterone-therapy-fda-label-changes-2026'],
  'injectables/testosterone-propionate': ['testosterone-cypionate-vs-enanthate-vs-propionate', 'testosterone-therapy-fda-label-changes-2026'],
  'injectables/testosterone-undecanoate': ['testosterone-cypionate-vs-enanthate-vs-propionate', 'testosterone-therapy-fda-label-changes-2026'],
  'injectables/testosterone-base': ['testosterone-cypionate-vs-enanthate-vs-propionate', 'testosterone-therapy-fda-label-changes-2026'],
  'injectables/testosterone-blends': ['testosterone-cypionate-vs-enanthate-vs-propionate', 'testosterone-therapy-fda-label-changes-2026'],
  'injectables/winstrol-stanozolol': ['winstrol-stanozolol-tablets-injectable-guide'],
  'orals/winstrol-stanozolol': ['winstrol-stanozolol-tablets-injectable-guide'],
  'orals/anavar-oxandrolone': ['anavar-oxandrolone-guide'],
  'orals/turinabol': ['turinabol-oral-turinabol-guide'],
  'orals/anadrol-oxymetholone': ['anadrol-oxymetholone-guide'],
  'orals/primobolan-methenolone-acetate': ['primobolan-methenolone-acetate-enanthate-guide'],
  'injectables/methenolone-primobolan': ['primobolan-methenolone-acetate-enanthate-guide'],
  'injectables/boldenone': ['boldenone-undecylenate-equipoise-guide'],
  'peptides/growth-hormone': ['hgh-kits-vials-pens-iu-explained', 'is-hgh-legal-us-uk-canada'],
  'peptides/peptides': ['bpc-157-peptides-fda-hhs-wada-2026'],
};

/** The articles a compound page shows: its own guides, then its category's, four at most. */
export function groupArticles(categorySlug: string, groupSlug: string): ArticleSlug[] {
  const own = GROUP_ARTICLES[`${categorySlug}/${groupSlug}`] ?? [];
  const general = (CATEGORY_COPY[categorySlug]?.articles ?? []).filter((slug) => !own.includes(slug));
  return [...own, ...general].slice(0, 4);
}

/** What each compound is. Keyed `<category>/<group segment>`. */
export const GROUP_COPY: Record<string, string> = {
  'injectables/blends':
    'Pre-mixed injectables that combine two or more compounds or esters in one vial. Each label lists its components and the amount of each.',
  'injectables/testosterone-enanthate':
    'Testosterone with an enanthate ester attached, supplied as an oil-based solution for injection.',
  'injectables/testosterone-propionate':
    'Testosterone with the shorter propionate ester, supplied as an oil-based solution for injection.',
  'injectables/testosterone-cypionate':
    'Testosterone with a cypionate ester, supplied as an oil-based solution for injection. It is the form of testosterone most often prescribed in the United States.',
  'injectables/nandrolone':
    'Nandrolone is an injectable steroid, sold mainly as nandrolone decanoate and nandrolone phenylpropionate. In the United States it is a Schedule III controlled substance, and in the United Kingdom a Class C drug. The laws differ from one country to the next, so check our law guide for yours. Our certificate guide explains how to check a batch.',
  'injectables/drostanolone':
    'Drostanolone, known as Masteron, supplied as the propionate or enanthate ester for injection.',
  'injectables/methenolone-primobolan':
    'Methenolone enanthate, sold as Primobolan Depot, for injection.',
  'injectables/testosterone-blends':
    'Several testosterone esters in one vial, in the style of Sustanon. Each label lists the esters it contains and the amount of each.',
  'injectables/boldenone':
    'Boldenone undecylenate, known as Equipoise, a steroid originally developed as a veterinary medicine.',
  'injectables/trenbolone':
    'Trenbolone as the acetate, enanthate or hexahydrobenzylcarbonate ester. Trenbolone was developed for veterinary use and is not approved as a human medicine today.',
  'injectables/winstrol-stanozolol':
    'Stanozolol as an injectable suspension, sold as Winstrol Depot.',
  'injectables/trestolone-acetate-ment':
    'Trestolone, also called MENT, as the acetate or enanthate ester: a synthetic androgen studied as a male contraceptive and never approved as a medicine.',
  'injectables/testosterone-undecanoate':
    'Testosterone undecanoate for injection, the long-acting ester used in medicines such as Nebido.',
  'injectables/testosterone-base':
    'Testosterone with no ester attached, supplied as a water-based suspension.',

  'orals/winstrol-stanozolol':
    'Stanozolol is a synthetic anabolic steroid derived from dihydrotestosterone, best known under the brand name Winstrol. This page lists the oral tablets. In the United States stanozolol is a Schedule III controlled substance.',
  'orals/dianabol-methandienone': 'Methandienone, also called methandrostenolone, in tablets sold under the Dianabol name.',
  'orals/anavar-oxandrolone': 'Oxandrolone tablets, sold as Anavar.',
  'orals/anadrol-oxymetholone': 'Oxymetholone tablets, sold as Anadrol.',
  'orals/turinabol':
    'Turinabol is the brand name for chlorodehydromethyltestosterone, sold as oral tablets. Like other oral steroids, it is processed by the liver. Anabolic steroids are controlled in most countries, including as Schedule III substances in the United States and Class C drugs in the United Kingdom. Our law guide covers each country, and our health guide sets out what is known about oral steroids.',
  'orals/halotestin-fluoxymesterone': 'Fluoxymesterone tablets, sold as Halotestin.',
  'orals/primobolan-methenolone-acetate': 'Methenolone acetate tablets, the oral form of Primobolan.',
  'orals/methyltestosterone': 'Methyltestosterone in tablets and capsules.',
  'orals/superdrol-methasterone':
    'Methasterone, also called methyldrostanolone and best known as Superdrol, is an oral anabolic steroid that was never approved as a medicine.',

  'post-cycle/arimidex-anastrozole': 'Anastrozole, sold as Arimidex, an aromatase inhibitor prescribed for breast cancer.',
  'post-cycle/proviron-mesterolone': 'Mesterolone, sold as Proviron, an oral androgen.',
  'post-cycle/clomid-clomiphene': 'Clomiphene citrate, sold as Clomid, a selective estrogen receptor modulator prescribed to induce ovulation.',
  'post-cycle/nolvadex-tamoxifen': 'Tamoxifen, sold as Nolvadex, a selective estrogen receptor modulator prescribed for breast cancer.',
  'post-cycle/aromasin-exemestane': 'Exemestane, sold as Aromasin, a steroidal aromatase inhibitor prescribed for breast cancer.',
  'post-cycle/letrozole-femara': 'Letrozole, sold as Femara, an aromatase inhibitor prescribed for breast cancer.',
  'post-cycle/cabergoline-dostinex': 'Cabergoline, sold as Dostinex, a dopamine agonist prescribed for raised prolactin.',
  'post-cycle/hcg': 'Human chorionic gonadotropin (hCG), a hormone medicine supplied as a powder to be made up for injection.',
  'post-cycle/raloxifene-evista': 'Raloxifene, sold as Evista, a selective estrogen receptor modulator prescribed for osteoporosis after the menopause.',
  'post-cycle/finasteride-and-dutasteride': 'Finasteride and dutasteride, 5-alpha-reductase inhibitors prescribed for hair loss and an enlarged prostate.',

  'peptides/peptides': 'Peptides such as BPC-157, TB-500 and growth-hormone secretagogues. Most are not approved medicines anywhere.',
  'peptides/glp-1-semaglutide-tirzepatide-retatrutide':
    'Semaglutide and tirzepatide are the active ingredients of the prescription medicines Ozempic, Wegovy and Rybelsus, and Mounjaro and Zepbound. Retatrutide acts on three hormone receptors (GIP, GLP-1 and glucagon), and cagrilintide is a long-acting analogue of amylin. Vials hold powder to be mixed with water; pens hold the solution ready to use.',
  'peptides/sarms': 'Selective androgen receptor modulators such as ostarine, ligandrol and RAD-140. No SARM is an approved medicine in any country.',
  'peptides/growth-hormone': 'Somatropin, the recombinant form of human growth hormone, supplied as a powder or in pens for injection.',

  'fat-burners/clenbuterol': 'Clenbuterol hydrochloride, a beta-2 agonist that is not approved for human use in the United States.',
  'fat-burners/liothyronine-t3': 'Liothyronine (T3), a thyroid hormone prescribed for an underactive thyroid.',
  'fat-burners/levothyroxine-t4': 'Levothyroxine (T4), a thyroid hormone prescribed for an underactive thyroid.',
  'fat-burners/sibutramine': 'Sibutramine, a weight-loss drug withdrawn from the US and EU markets in 2010.',
};

/*
  A short passage with links, shown on ONE page only. GROUP_COPY cannot carry these: every product
  page in a group reads it for "About this compound", so a line about one brand there would appear
  on every other brand's listing. Links are written [label](/path), internal paths only, and
  rendered by components/shop/linked-text.tsx. Facts are as printed on the boxes in the listing
  photographs; the policy for GROUP_COPY applies (no dosing, no effect claims).
*/
export const GROUP_NOTES: Record<string, string> = {
  'peptides/growth-hormone':
    'Beltropin is a somatropin brand whose cartons carry the Beligas Pharmaceuticals name. As printed on the boxes in our photographs, the [Beltropin 100iu HGH Injection Kit](/product/beltropin-100iu-hgh-injection-kit-beligas-pharmaceuticals) holds ten 10 IU vials, the [Beltropin 36iu HGH EZuse Injection Pen](/product/beltropin-36iu-hgh-ezuse-injection-pen-beligas-pharmaceuticals) is one ready-to-use pen labelled 36 IU (12 mg) per mL, and the [Beligas 75iu HGH Injection Kit](/product/beligas-75iu-hgh-injection-kit-beligas-pharmaceuticals) holds ten 2.5 mg vials with ten vials of bacteriostatic water.',
};

/*
  A brand page's introduction, in place of the Brand row's plain-text description, where it needs
  links. The row's description stays as it is: the Manufacturers page, the home page's brands row
  and the header menu (first sentence) still read it, and none of them renders links.
*/
export const BRAND_INTROS: Record<string, string> = {
  'beligas-pharmaceuticals':
    'Products carrying the Beligas Pharmaceuticals label, as photographed for this catalogue. They include Beltropin, a somatropin (growth hormone) brand: the [Beltropin 100iu HGH Injection Kit](/product/beltropin-100iu-hgh-injection-kit-beligas-pharmaceuticals) and the [Beltropin 36iu HGH EZuse Injection Pen](/product/beltropin-36iu-hgh-ezuse-injection-pen-beligas-pharmaceuticals), alongside the [Beligas 75iu HGH Injection Kit](/product/beligas-75iu-hgh-injection-kit-beligas-pharmaceuticals).',
};

const LINK = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

/** The same text with the link markup removed, for structured data and meta descriptions. */
export function stripLinks(text: string): string {
  return text.replace(LINK, (_match, label: string) => label);
}
