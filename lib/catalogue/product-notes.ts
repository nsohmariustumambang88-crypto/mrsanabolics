import 'server-only';
import { formatPrice } from '@/lib/format';

/*
  Notes the shop has written for individual products, shown on the product page as "From the
  shop" and used as the Product JSON-LD description.

  Why they exist: most of a product page is the same template text on all ~790 products, so
  search engines treat the pages as near-duplicates. A note says what is particular to ONE
  listing, in words written for it.

  Every fact in a note comes from one of three places, and nowhere else:

  - the pack in the product's photograph (read on 10 November 2026, see NOTES_CHECKED, on
    2 December 2026 for the second fifty, on 8 December 2026 for the third batch, or on
    28 December 2026 for the fourth);
  - the catalogue: manufacturer, group, the strength as listed;
  - arithmetic on those two.

  Where the photograph could not be read, the note says so rather than guess. The journal's
  editorial policy applies: no dosing, schedules, effects, benefits, or claims about purity or
  quality, and nothing presented as coming from a customer.

  Prices are NOT written into the prose, because the admin can change them. A note uses tokens
  that are filled in at render time from the live price:

    {price}  the listed price, "$75.00"
    {perMg}  price ÷ packMg — set packMg only when the label in the photograph shows both the
             strength (per mL or per tablet) and the size of the pack
    {perIu}  price ÷ packIu (growth hormone)
    {link}   the note's guide link, rendered as a real <a>

  A note that uses a token whose figure is missing is not shown at all (and logs an error), so a
  mistake here costs the note, never a wrong number on the page.

  Keyed by product slug. A product without a note renders exactly as before.
*/

/** The date the packs in the photographs were read for these notes. */
export const NOTES_CHECKED = '2026-11-10';

/** The date the packs of the second fifty were read. */
const DECEMBER = '2026-12-02';

/** The date the packs of the third batch were read. */
const DECEMBER_8 = '2026-12-08';

/**
  The date the packs of the fourth batch were read: every listing on the testosterone enanthate,
  nandrolone and trenbolone pages that had no note yet.
*/
const DECEMBER_28 = '2026-12-28';

/**
  The date three Bull Pharma notes were re-read against new photographs: Bull Pharma's own
  pictures of its current packaging (its site, November 2025), which replaced our photos of the
  old box on 6 December 2026.
*/
const BULL_PHOTOS = '2026-12-06';

type NoteLink = { href: string; text: string };

type ProductNoteSource = {
  /** Total milligrams in one pack, from the label in the photograph. */
  packMg?: number;
  /** Total international units in one pack (growth hormone). */
  packIu?: number;
  /** When the pack in the photograph was read, when not NOTES_CHECKED. */
  checked?: string;
  /** Plain-text paragraphs, with the tokens described above. */
  paragraphs: string[];
  link: NoteLink;
};

const GUIDE = {
  testE: '/blog/testosterone-enanthate-for-sale-buying-guide',
  nandrolone: '/blog/nandrolone-decanoate-deca-npp-guide',
  trenbolone: '/blog/trenbolone-acetate-enanthate-parabolan-guide',
  hgh: '/blog/hgh-kits-vials-pens-iu-explained',
  counterfeit: '/blog/how-to-spot-counterfeit-steroids',
  certificate: '/blog/how-to-read-a-certificate-of-analysis',
  pct: '/blog/post-cycle-therapy-complete-guide',
  sarms: '/blog/are-sarms-legal-fda-wada-tga',
} as const;

const PRODUCT_NOTES: Record<string, ProductNoteSource> = {
  'deustropin-4-12-deus-medical': {
    packMg: 40,
    packIu: 120,
    paragraphs: [
      'Deustropin 4/12 is somatropin from Deus Medical, and the carton in our photograph spells out the arithmetic: ten vials of 4 mg (12 IU) each, “10 vials 40mg (120IU)” in the box. The vials hold freeze-dried powder, and each label reads “Recombinant Human Growth Hormone [rDNA origin]” and “Keep refrigerated”.',
      'At {price} for the box, that is {perIu} per IU, or {perMg} per milligram, worked out from the label’s own totals.',
      'When it arrives, read the batch number and expiry date on the carton, then on each of the ten vials: they should match. Our {link} explains how IU and milligrams convert, and how kits, vials and pens differ.',
    ],
    link: { href: GUIDE.hgh, text: 'guide to growth hormone kits, vials and pens' },
  },

  'superbull-500-bull-pharma': {
    checked: BULL_PHOTOS,
    paragraphs: [
      'Superbull is Bull Pharma’s testosterone blend, which we list at {price} under Testosterone Blends, at 500 mg/mL. Our photographs are Bull Pharma’s own pictures of its current packaging: the front of the box reads “Superbull 500mg” and “Cont. Net. 10 ml.”, and the amber vial’s label reads “Superbull”, “500 mg / 10 ml”, “For Intramuscular use only” and “EXP: 12/2027”.',
      'Neither names the testosterone esters in the blend or their amounts, and “500 mg / 10 ml” does not say whether the 500 mg is per millilitre or for the whole vial, so we have not worked out a price per milligram. The expiry in the picture is on the vial Bull Pharma photographed; the one you receive carries its own batch number and expiry date.',
      'For a blend, the list of esters is the first thing to look for on arrival. The label should name each testosterone ester and its amount, and the amounts should add up to the total. Then check that the batch number and expiry date on the box match the vial. {link} covers the other warning signs on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'Our guide to spotting counterfeits' },
  },

  'testo-cypionate-1250-roid-plus': {
    paragraphs: [
      'We list Testo Cypionate 1250 from Roid Plus at {price}, filed under Testosterone Cypionate with a strength of 1250 mg/mL. We have to be plain about the photograph: it is a general Roid Plus product shot, and the print on the vials and cartons is too small to read. It shows blue cartons that each hold five vials in a moulded tray, with blue flip-off caps, and nothing more we can confirm.',
      'No other cypionate listing in our catalogue goes above 500 mg/mL, so treat the 1250 figure as unconfirmed until we have checked it against a pack. When yours arrives, each vial should carry its own label naming testosterone cypionate and its strength, with a batch number and expiry date that match the carton. Our {link} shows how that batch number ties a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'mtren-5-ultima-pharma': {
    packMg: 50,
    paragraphs: [
      'Ultima-MTREN sits on our Trenbolone page, but its label names a different compound: “Metribolone/Methyltrienolone 5mg” per millilitre, in a 10 ml vial of sterile oily solution for intramuscular injection. The vial’s panel reads “Each ml contains: Metribolone/Methyltrienolone USP 5mg”, in an oil base it does not name. We file it with the trenbolone listings because of its name, not its contents.',
      'That is 50 mg in the vial, so at {price} it works out to {perMg} per milligram, computed from the label.',
      'Check that the batch number and expiry date on the carton match the vial. Our {link} sets out how metribolone differs from the trenbolone esters, and why it is listed separately there.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'testo-e-250-mg-aburaihan': {
    packMg: 2500,
    paragraphs: [
      'Aburaihan’s Testosterone Enanthate 250 comes as a box of ten glass ampoules rather than a vial. The carton reads “Each ampoule (1ml) contains: Testosterone Enanthate 250 mg” and “Only for deep intramuscular injection”, and the photograph shows the ten ampoules in a white plastic tray.',
      'Ten ampoules at 250 mg is 2,500 mg in the box. At {price}, that comes to {perMg} per milligram, calculated from the label.',
      'Ampoules are printed one by one, so check each of them: the batch number and expiry date on every ampoule should match those on the carton. Our {link} compares every enanthate listing we stock, by strength, pack and price.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate buying guide' },
  },

  'genotropin-36-i-u-pfizer': {
    packMg: 12,
    packIu: 36,
    paragraphs: [
      'The pack in our photograph is Pfizer’s Genotropin GoQuick: “Genotropin 12 mg, powder and solvent for solution for injection”, somatropin, one pre-filled 1 ml pen to a carton, “Packed by Pfizer Manufacturing Belgium NV, Puurs, Belgium”. The photograph shows two cartons side by side; the 36 IU in our listing is the same 12 mg expressed in international units.',
      'At {price}, the 12 mg pen works out to {perMg} per milligram, or {perIu} per IU, computed from the label and the listing.',
      'Check that the batch number and expiry date on the carton match those on the pen. Our {link} converts IU to milligrams and explains how pens, cartridges and vials differ.',
    ],
    link: { href: GUIDE.hgh, text: 'growth hormone guide' },
  },

  'aromalyn-25-driada-medical': {
    paragraphs: [
      'Aromalyn is exemestane from Driada Medical, sold here at {price} and filed under Aromasin (Exemestane). The carton in our photograph is mostly illustration: two classical warriors in grey wash above the words “Driada Medical”, “Aromalyn” and “Exemestane”, with a few loose white tablets beside it.',
      'The face we can see gives neither the strength nor the number of tablets. The 25 mg per tablet in our listing is therefore ours, not the photograph’s, and we have left the price per milligram out.',
      'Both details should be printed on the pack you receive, with a batch number and expiry date on the carton that are repeated on the blister or container inside. If any of them is missing, our {link} explains why that matters.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'andropen-450-british-dragon': {
    paragraphs: [
      'Andropen 450 is a British Dragon injectable, listed at {price} under Blends with a strength of 450 mg/mL. The photograph shows two red-and-silver vials labelled “Andropen 450” and “10 ML – VIAL”, with a QR code and the line “Store at 20°C – 25°C (68°F – 77°F). Protect from sunlight. Keep away from children.”',
      'What it does not show is what the 450 is made of. No ester names or amounts are visible, and the label we can see gives no per-millilitre figure, so we have not computed a price per milligram.',
      'That is the first thing to read when the vial arrives: a blend’s label should name each ester and its amount per millilitre. Check also that the batch number and expiry date on the vial match the box. Our {link} lists the other warning signs on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'testosterone-enanthate-250-mg-gomeisa-labs': {
    packMg: 2500,
    paragraphs: [
      'The box in our photograph is branded Testoviron: “Testosterone Enanthate, 250mg/ml, 10 Ampoules of 1 ml”, produced by Gomeisa Labs, under a red top printed with maple leaves and with a QR code on the side. We list it as Testosterone Enanthate 250 mg at {price}; it comes as ten ampoules rather than a vial.',
      'Ten 1 ml ampoules at 250 mg/ml hold 2,500 mg between them, which puts the price at {perMg} per milligram, worked out from the label.',
      'With ampoules, the thing to check is that every one carries the same batch number and expiry date as the carton. Our {link} has a table of every enanthate listing we stock, with the pack each label shows.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'anavar-10-beligas-pharmaceuticals': {
    packMg: 1000,
    paragraphs: [
      'Our Anavar 10 from Beligas Pharmaceuticals is the pack printed “Anavar-Lite Extra”: oxandrolone tablets USP, “Oxandrolone 10mg/tab.”, in two blister strips of 50, 100 tablets in all. The carton carries a QR code and the Beligas cross. The brand’s 50 mg Pro-Anavar uses the same carton design, so read the strength rather than going by the look of the box.',
      '100 tablets of 10 mg is 1,000 mg of oxandrolone, so at {price} the label works out to {perMg} per milligram.',
      'Each of the two strips should be printed with the same batch number and expiry date as the carton. Our {link} explains how to match that batch number to the certificate that goes with it.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'testosterone-trenbolone-lon-300-beligas-pharmaceuticals': {
    packMg: 3000,
    paragraphs: [
      'Beligas prints this one as “Testosterone Trenbolone Long 300”: one 10 mL vial, 300 mg/mL in all. The carton breaks that down as “Testosterone Enanthate 200mg/ml, Trenbolone Enanthate 100mg/ml, USP injection”, for intramuscular use only. It names Beligas Pharmaceuticals, a division of Frontière Médicale, “Formulated in Belgium” and “Manufactured in India”.',
      'That is 3,000 mg in the vial, so at {price} the cost is {perMg} per milligram, computed from the label.',
      'Because it is a blend, check that your vial’s label names both esters with those amounts, and that its batch number and expiry date match the carton. Our {link} explains how trenbolone enanthate differs from the other trenbolone esters.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'test-tren-400-beligas-pharmaceuticals': {
    packMg: 4000,
    paragraphs: [
      'As the name on the pack says, “Test Tren Bold Blend 400” holds three esters, not two: testosterone enanthate 150 mg/mL, boldenone undecylenate 150 mg/mL and trenbolone enanthate 100 mg/mL, 400 mg/mL in all. It is one 10 mL vial from Beligas Pharmaceuticals, priced at {price}.',
      'At 4,000 mg per vial, that is {perMg} per milligram on the label’s figures.',
      'The boldenone matters when you compare this with two-ester blends, so check that your vial and carton both list all three esters with those amounts. The batch number and expiry date should match between the two as well. Our {link} covers the trenbolone esters.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'testomed-100-deus-medical': {
    packMg: 1000,
    paragraphs: [
      'Testomed 100 is testosterone with no ester, which Deus Medical labels “Testosterone Base 100 mg/ml”. The carton reads “10 Ampoules / x 1 mL, Sterile Solution, For I.M. injection only”, so the pack is ten ampoules rather than a vial. In the photograph the ampoule carries its own print: the product name, a batch number and a manufacturing date.',
      'Ten 1 mL ampoules at 100 mg/ml make 1,000 mg, or {perMg} per milligram at {price}, from the label’s figures.',
      'That print on each ampoule is what to check: its batch number should match the carton’s, and both should show an expiry date. Our {link} explains how a batch number ties a pack to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'anomass-400-mix-nakon-medical': {
    paragraphs: [
      'Nakon Medical’s Anomass, sold as “400 Mix”, is one 10ml vial of sterile oily solution for intramuscular injection. The vial names three esters: “Testosterone Enanthate 150mg, Boldenone Undecylenate 150mg, Trenbolone Enanthate 100mg”. Those add up to the 400 on the carton, but the part of the label in our photograph does not say whether the amounts are per millilitre, so we have not worked out a price per milligram. It is {price} here, filed under Blends.',
      'On the pack you receive, look for the per-millilitre wording, all three ester names with their amounts, and a batch number and expiry date that match between carton and vial. Our {link} explains how to check which ester, or which mix of esters, a label names.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'equipoise-200-mg-gomeisa-labs': {
    packMg: 2000,
    paragraphs: [
      'Gomeisa Labs prints this boldenone as “Equipoise, Boldenone Undecylenate, 200mg/ml, 10 Ampoules of 1 ml”, in the same red-topped carton as its Testoviron: ten ampoules rather than a vial, at 200 mg in each millilitre.',
      'That is 2,000 mg of boldenone undecylenate across the box, which puts the price, {price}, at {perMg} per milligram, worked out from the label.',
      'With ampoules, every one should repeat the batch number and expiry date printed on the carton, and an ampoule without them is worth asking us about. Our {link} explains how to read the test certificate for a batch, and what it can and cannot tell you.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'anomass-400-ultima-pharma': {
    packMg: 4000,
    paragraphs: [
      'Ultima-Anomass 400 Mix is a 10 ml vial of sterile oily solution, and its label spells out the contents in full: “Each ml contains: Testosterone Enanthate USP 150mg, Boldenone Undecylenate USP 150mg, Trenbolone Enanthate USP 100mg, Oil Base q.s.” The carton repeats the three strengths per ml.',
      'That is 400 mg/ml and 4,000 mg in the vial, so at {price} it costs {perMg} per milligram, computed from the label.',
      'Check that the carton and vial agree on all three esters and their amounts, and on the batch number and expiry date. Nakon Medical sells a blend under the same name with the same three amounts, so the manufacturer’s name is worth confirming too. Our {link} explains trenbolone enanthate and the other esters.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'mass-stack-500-ultima-pharma': {
    packMg: 5000,
    paragraphs: [
      'Mass-Stack 500 is printed “Ultima-Mass/Stack 500 Mix” and combines two compounds in one 10 ml vial: “Testosterone Enanthate USP 300mg” and “Deca Durabolin (Nandrolone) USP 200mg” in each ml, in an oil base. The label uses the trade name Deca Durabolin and does not spell out the nandrolone ester, so that is one detail to look for on your pack.',
      '500 mg/ml across 10 ml is 5,000 mg. At {price}, the label works out to {perMg} per milligram.',
      'Check that the carton and vial give the same two strengths and the same batch number and expiry date. Our {link} explains nandrolone decanoate, how it differs from NPP, and how to compare listings.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'primo-100-ultima-pharma': {
    packMg: 1000,
    paragraphs: [
      'Ultima-Primo 100 is methenolone enanthate, 100 mg per ml in a 10 ml vial of sterile oily solution for intramuscular injection. The vial’s panel reads “Each ml contains: Methenolone Enanthate USP 100mg, Oil Base q.s.”, which matches our listing.',
      'At {price}, the 1,000 mg in the vial costs {perMg} per milligram, worked out from the label.',
      'Our catalogue also lists methenolone acetate, so check that the label on your vial names the enanthate ester, and that its batch number and expiry date match the carton. Our {link} goes through the other details worth checking on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'peg-mgf-deus-medical': {
    packMg: 2,
    paragraphs: [
      'PEG MGF from Deus Medical is a single vial of freeze-dried powder. The carton spells it out: “Pegylated Mechano Growth Factor”, “Content: 1 vial of Sterile Lyophilized Powder”, 2 mg per vial. Its storage panel reads “Keep refrigerated (2°–8°C). Do not freeze. Protect from light.”',
      'One 2 mg vial at {price} is {perMg} per milligram, computed from the label.',
      'The carton’s warning says “Do not use after the exp date”, so an expiry date should be printed on it; check that it and the batch number match the vial. Our {link} explains what a test certificate for a batch should state.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'adex-1-nakon-medical': {
    packMg: 50,
    paragraphs: [
      'Adex 1 is Nakon Medical’s anastrozole: “Anastrozole 1mg” on the front of the carton and “2 x 25 Tablets, For oral use only” on the side, so 50 tablets in two blister strips. The strips in our photograph are printed with the Nakon Medical name across the foil.',
      '50 tablets at 1 mg is 50 mg of anastrozole. At {price}, that is {perMg} per milligram, calculated from the label.',
      'Check that each strip carries the same batch number and expiry date as the carton, and that the count is two full strips of 25. Our {link} goes through the other warning signs on a pack, and what to do if you find one.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'razor-200-xt-labs': {
    packMg: 2000,
    paragraphs: [
      'XT Labs’ Razor is a three-ester blend at 200 mg/mL in one 10 mL vial. The carton’s side panel lists the contents: testosterone propionate 100 mg/mL, drostanolone propionate 50 mg/mL and trenbolone acetate 50 mg/mL. The vial names the same three, and the panel has printed fields for the batch number and expiry date.',
      '2,000 mg in the vial at {price} comes to {perMg} per milligram, from the label’s figures.',
      'Check that the three amounts on your carton and vial agree, and that the batch and expiry fields are filled in and match. Our {link} explains how trenbolone acetate differs from trenbolone enanthate.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'nolvadex-10-ryzen-pharmaceuticals': {
    packMg: 500,
    paragraphs: [
      'Ryzen Pharmaceuticals’ Nolva 10 is tamoxifen citrate. The carton reads “Nolva 10”, “Nolvadex 10mg”, “For oral application only” and “2 x 25 tablets”, so the box holds 50 tablets of 10 mg.',
      'That is 500 mg of tamoxifen citrate, which at {price} works out to {perMg} per milligram, computed from the label.',
      'Our photograph shows the carton only. When yours arrives, check that each of the two strips inside is printed with the same batch number and expiry date as the box, and that the strips are sealed. Our {link} explains what a certificate of analysis should list for a batch like this, and how to confirm one with the laboratory.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate guide' },
  },

  'oxyplex-50-xt-labs': {
    packMg: 3750,
    paragraphs: [
      'XT Labs prints the name as Oxiplex (our listing spells it OxyPLex): oxymetholone, 50 mg per tablet, “Content: 75 Tablets”, for oral use only. It comes in a black screw-top tub inside a white carton, and the tub’s own label repeats the strength.',
      '75 tablets of 50 mg is 3,750 mg, so at {price} the cost is {perMg} per milligram on the label’s figures.',
      'With a tub rather than blister strips, the batch number and expiry date should appear on both the tub and the carton; check that they match, and that the tub was sealed when it reached you. Our {link} lists the other things to look at on arrival.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'mtren-5-nakon-medical': {
    paragraphs: [
      'Nakon Medical’s MTREN is labelled “Metribolone/Methyltrienolone 5mg”, in a 10ml vial of sterile oily solution for intramuscular injection; the carton repeats “5” and “10ml” and says it holds one vial. We file it on the Trenbolone page because of its name, but the pack names metribolone, a different steroid.',
      'The front label does not say whether the 5 mg is per millilitre, so we have not computed a price per milligram. It is {price}.',
      'Check that your vial states the strength per millilitre and carries a batch number and expiry date matching the carton. Our {link} describes metribolone separately from the trenbolone esters and lists both MTren listings apart from the rest.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'te-300-intex-pharma': {
    packMg: 3000,
    paragraphs: [
      'Intex Pharma’s TE-300 is testosterone enanthate at 300 mg/ml in a 10 ml vial. The name on the front is printed in a holographic finish, and the carton’s side panel repeats “300mg Testosterone Enanthate” per ml “in oil solution”. The rest of that panel’s small print is not legible in our photograph.',
      'At {price}, the 3,000 mg in the vial works out to {perMg} per milligram, computed from the label.',
      'Check that the batch number and expiry date on the carton match the vial, and that the oil named on your pack is stated in full. Our {link} compares every enanthate listing we stock, and explains why the price per milligram is the fairer comparison.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'enantat-250-dragon-pharma': {
    packMg: 2500,
    paragraphs: [
      'Dragon Pharma’s Enantat 250 is a 10 ml vial of testosterone enanthate at 250 mg/ml. Everything is on the vial itself: the strength and volume, “For intramuscular use only”, storage at 20–25 °C (68–77 °F), protected from light, and printed LOT and EXP fields.',
      '2,500 mg per vial at {price} works out to {perMg} per milligram, calculated from the label.',
      'Those LOT and EXP fields are what to check. Both should be printed rather than blank, and they should match any outer packaging that comes with the vial. Our {link} explains what to read on an enanthate label, and why a printed strength is a claim rather than a measurement.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'anavar-10mg-gomeisa-labs': {
    packMg: 500,
    paragraphs: [
      'Gomeisa Labs’ Anavar is oxandrolone, 10mg per tablet, 50 tablets to the carton, which reads “Produced by Gomeisa Labs / Montreal – Canada” and carries a QR code on top. The tablets in our photograph are red and round, in a clear blister.',
      '50 tablets of 10 mg make 500 mg, so the price of {price} is {perMg} per milligram, from the label’s figures.',
      'Check the batch number and expiry date on the carton against the back of each blister strip, and count the tablets: there should be 50. Our {link} covers the warning signs to look for on a pack, and what to do if you find one.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'cut-mix-150-ultima-pharma': {
    packMg: 1500,
    paragraphs: [
      'Ultima-Cut Mix 150 puts three compounds in one 10 ml vial: “Testosterone Propionate USP 50mg, Trenbolone Acetate USP 50mg, Drostanolone Propionate USP 50mg” in each ml, in an oil base, 150 mg/ml in total. The carton repeats the three amounts per ml.',
      'That is 1,500 mg in the vial; at {price} it comes to {perMg} per milligram, calculated from the label.',
      'Since three compounds share the vial, read the label for all three names and amounts and check that they agree with the carton, along with the batch number and expiry date. Our {link} sets out the trenbolone esters and how to check which one, or which mix, a label names.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'hexyl-450-kalpa-pharmaceuticals': {
    packMg: 4500,
    paragraphs: [
      'Kalpa Pharmaceuticals labels Hexyl 450 simply “Testosterone Mix, 450 mg/ml, 10 ml”, for intramuscular use only, with a QR code on the vial. The vial in our photograph does not say which testosterone esters make up the 450 mg, and our listing does not either.',
      'At {price}, 4,500 mg in the vial is {perMg} per milligram, computed from the label.',
      'A blend should name each ester and its amount, so look for that on the pack you receive, along with a batch number and expiry date that match the carton. If the ester list is absent, ask us. Our {link} explains why an incomplete label is worth questioning.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anadrol-50-pharmaqo': {
    packMg: 3000,
    paragraphs: [
      'Pharmaqo’s Anadrol 50 comes in a foil pouch, not a carton: “Anadrol 50 (Oxymetholone), 50MG X 60 TABLETS”, with “Keep out of reach of children”, “Store below 30°”, “Protect from light” and “Do not refrigerate”, and a QR code marked “Scan me”.',
      'Sixty 50 mg tablets is 3,000 mg; at {price} that is {perMg} per milligram, worked out from the label.',
      'The face of the pouch in our photograph shows no batch number or expiry date, so look for them on the back of yours and on any strip inside. If they are missing, tell us. The brand’s Anavar 50 comes in a near-identical green pouch, so read the compound name too. Our {link} lists other signs to look at.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'winstrol-10-pharmaqo-us': {
    packMg: 1000,
    paragraphs: [
      'Our Winstrol 10, listed under the maker name Pharmaqo US, is shown in a pouch printed “Pharmaqo” and “Winstrol (Stanozolol), 10MG X 100 TABLETS”; nothing on the face of the pouch says “US”. It carries the same lines as the brand’s other pouches: keep out of reach of children, store below 30°, protect from light, do not refrigerate.',
      '100 tablets of 10 mg is 1,000 mg of stanozolol, or {perMg} per milligram at {price}, from the label’s figures.',
      'Look on the back of the pouch for the batch number and expiry date, then match the batch number to the certificate for that batch. Our {link} explains how, and what a certificate can and cannot prove.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'cypionat-250-hutech-labs': {
    paragraphs: [
      'Hutech Labs labels this testosterone cypionate “Test C 25…” on a black-and-yellow vial. The strength runs off the edge of our photograph, which is why we have not computed a price per milligram. The parts we can read say “Testosterone Cy…”, “10ML Sterile Multiple…”, “For Intramuscular Use”, a storage range starting at 5°C, and “Keep out of reach”.',
      'Our listing calls it Cypionat 250, at 250 mg/mL, for {price}.',
      'When it arrives, turn the vial and read the full strength line, which should say 250 mg per mL to match the listing. Look for the batch number and expiry date as well. Our {link} explains how those numbers connect a vial to its test certificate.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'turanaxyl-10-kalpa-pharmaceuticals': {
    packMg: 1000,
    paragraphs: [
      'Turanaxyl is Kalpa Pharmaceuticals’ 4-chlorodehydromethyltestosterone, filed on our Turinabol page. It comes in a foil pouch that reads “10 mg/tab”, “100 tabs” and “Manufactured under license by Kalpa Pharmaceuticals”, with “Protect from light, keep away from children” along the foot.',
      '100 tablets at 10 mg is 1,000 mg; at {price} the label’s figures give {perMg} per milligram.',
      'The front of the pouch shows a QR code but no batch number or expiry date, so check the back and any strips inside for both. Our {link} lists the other warning signs to look for on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'primobull-100-bull-pharma': {
    paragraphs: [
      'Primobull is Bull Pharma’s methenolone, photographed in its box: “Primobull 100mg” and “Cont. Net. 10 ml.”, with the vial showing through a window. Our listing gives methenolone enanthate at 100 mg/mL, for {price}.',
      'The photograph does not name the ester, and the strength line on the vial is partly hidden, so it cannot tell us whether the 100 mg is per millilitre. We have left the price per milligram out for that reason.',
      'When the box arrives, read the vial for the compound and ester, the strength per millilitre, and a batch number and expiry date that match the box. Our catalogue also lists methenolone acetate, so the ester matters. Our {link} covers the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'propionat-100-dragon-pharma': {
    paragraphs: [
      'Propionat 100 from Dragon Pharma is testosterone propionate in a 10 ml vial, with the same label layout as the brand’s Enantat 250: “For intramuscular use only”, storage at 20–25 °C (68–77 °F), protect from light, keep away from children, and printed LOT and EXP fields.',
      'The strength figure is turned away from the camera in our photograph, so the 100 mg/mL comes from our listing and we have not computed a price per milligram. It is {price}.',
      'Check that your vial’s label gives 100 mg per ml, and that the LOT and EXP fields are filled in. Our {link} explains how the lot number links a vial to its test certificate.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'genotropin-16-i-u-pfizer': {
    packMg: 5.3,
    packIu: 16,
    paragraphs: [
      'This is the smaller Genotropin GoQuick pen from Pfizer: “Genotropin 5.3mg, powder and solvent for solution for injection”, somatropin, one pre-filled 1 ml pen to a carton, packed by Pfizer Manufacturing Belgium NV in Puurs. The 16 IU in our listing is the same 5.3 mg expressed in international units.',
      'At {price}, 5.3 mg works out to {perMg} per milligram, or {perIu} per IU, computed from the label and the listing.',
      'Check that the batch number and expiry date on the carton match the pen. Our {link} explains IU, milligrams and the pen format, and why a printed strength is a claim rather than a measurement.',
    ],
    link: { href: GUIDE.hgh, text: 'growth hormone guide' },
  },

  'deca-300-hemi-pharma': {
    paragraphs: [
      'Hemi Pharma’s Deca 300 is labelled “Nandrolone Decanoate 300mg” and “For intramuscular use only”, with the maker’s name printed on the green flip-off cap and its seal as well as on the label.',
      'In our photograph the fill volume is partly hidden under overlapping print, and the strength line does not say per millilitre, so we have not worked out a price per milligram. Our listing gives 300 mg/mL, at {price}.',
      'On arrival, check that the cap seal is unbroken, that the label states both the strength per millilitre and the volume, and that a batch number and expiry date are printed. Our {link} explains nandrolone decanoate, how it differs from NPP, and what the licensed product contains.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'deca-500-ultima-pharma': {
    packMg: 5000,
    paragraphs: [
      'Ultima-Deca 500 is nandrolone decanoate at 500 mg per ml, in a 10 ml vial of sterile oily solution for intramuscular injection. The vial’s panel reads “Each ml contains: Nandrolone Decanoate USP 500mg, Oil Base q.s.”, and the carton repeats the strength.',
      '5,000 mg in the vial at {price} is {perMg} per milligram, computed from the label.',
      'Several of our nandrolone listings are 250 or 300 mg/ml, so read the figure on your vial: it should say 500 mg/ml. Check too that the batch number and expiry date match between carton and vial. Our {link} compares every nandrolone listing we stock.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'test-e-300-beligas-pharmaceuticals': {
    packMg: 3000,
    paragraphs: [
      'Beligas sells this testosterone enanthate as “Etho Testosterone”: “testosterone enanthate injection, USP, 300 mg/mL”, one 10 mL vial, for intramuscular use only. We list it as Test E 300 at {price}. The carton names Beligas Pharmaceuticals, a division of Frontière Médicale, “Formulated in Belgium” and “Manufactured in India”, and has a QR code on the side.',
      'That is 3,000 mg per vial, so the label works out to {perMg} per milligram.',
      'Check that the vial and the carton show the same batch number and expiry date. Our {link} lists every enanthate listing we stock side by side, with the pack each label shows.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'testo-enanthate-1250-roid-plus': {
    paragraphs: [
      'Testo Enanthate 1250 is listed under Roid Plus at {price}, with a strength of 1250 mg/mL. Its photograph is the same general Roid Plus shot as our cypionate listing: blue cartons each holding five vials in a tray, blue caps, and print too small to read. We cannot confirm the ester, the strength or the fill from it, so there is no price per milligram here.',
      'No other enanthate listing in our catalogue goes above 500 mg/mL, so treat 1250 as unconfirmed until we have checked a pack. On yours, each vial should name testosterone enanthate and its strength, with a batch number and expiry date matching the carton. Our {link} covers what an enanthate label should state.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'testoplex-e-300-xt-labs': {
    packMg: 3000,
    paragraphs: [
      'XT Labs’ Testoplex-E is testosterone enanthate, 300 mg per mL, in one 10 mL vial. The carton prints the strength as “300mg | mL”, and its side panel gives the content, the maker and a warning block, with Batch and Exp. Date fields at the foot. The vial repeats “300mg” and “10mL”.',
      'At {price}, the 3,000 mg in the vial works out to {perMg} per milligram, computed from the label.',
      'Those Batch and Exp. Date fields should be filled in and should match what is printed on the vial. Our {link} compares every enanthate listing we stock and explains why a single compound, strength and fill on the label is what to look for.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'testoxyl-e-250-kalpa-pharmaceuticals': {
    packMg: 2500,
    paragraphs: [
      'The name on this Kalpa Pharmaceuticals vial is “Testoxyl Enanthate 250”: testosterone enanthate, 250 mg/ml, 10 ml, for intramuscular use only, with a QR code and storage at 20–25 °C (68–77 °F). Our listing calls it Testoxyl E 250.',
      'The vial holds 2,500 mg, which at {price} works out to {perMg} per milligram on the label’s figures.',
      'Kalpa’s Hexyl 450 vial wears the same teal label design, so read the name and strength rather than going by colour. Then check that the batch number and expiry date on the vial match the carton. Our {link} sets the enanthate listings side by side.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'ena-test-250-omega-lab': {
    packMg: 2500,
    paragraphs: [
      'Omega Lab’s Enatest is testosterone enanthate, 250 mg/ml, in a 10ml vial. The vial is brown glass with a red flip-off cap, and both the vial and the purple carton carry the strength. The carton’s side panel restates the contents and has a printed batch number field beneath them, beside a QR code.',
      'At {price}, 2,500 mg works out to {perMg} per milligram, calculated from the label.',
      'Read the batch number on the side of the carton and check it against the vial; the expiry date should be printed on both. Our {link} explains what to compare between enanthate packs, and how our listings line up.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'anavar-10-saxon-pharmaceuticals': {
    paragraphs: [
      'Saxon Pharmaceuticals’ Anavar is “oxandrolone tablets USP 10mg”, marked “Active Formula” and “For Oral use only”, with white tablets in a foil blister beside the carton.',
      'The face of the carton in our photograph does not give the number of tablets, and only part of the blister is visible, so we have not worked out a price per milligram. It is {price}, filed under Anavar (Oxandrolone).',
      'Count the tablets when the pack arrives, and check that the blister and carton show the same batch number and expiry date. Our {link} explains how a batch number connects a pack to its certificate, and how to confirm a certificate with the laboratory.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'anavar-50-beligas-pharmaceuticals': {
    packMg: 5000,
    paragraphs: [
      'Our Anavar 50 from Beligas is the pack printed “Pro-Anavar Extra”: oxandrolone tablets USP, “Oxandrolone 50mg/tab.”, two strips of 50, 100 tablets in all. It uses the same carton design as the brand’s 10 mg Anavar-Lite, so the strength printed under the name is the detail to read.',
      '100 tablets at 50 mg is 5,000 mg; at {price} that comes to {perMg} per milligram, from the label.',
      'Check that both blister strips repeat the carton’s batch number and expiry date, and that the strength on the strips matches the 50 mg on the box. Our {link} covers the other warning signs on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anavar-50-dragon-pharma': {
    packMg: 5000,
    paragraphs: [
      'Dragon Pharma’s Anavar 50 comes in a white foil pouch: “Anavar 50, Oxandrolone, 50 mg/tab, 100 Tabs”, for oral use only, with storage at 20–25 °C (68–77 °F), protected from sunlight. Printed LOT and EXP fields sit on the front of the pouch, where they are easy to find.',
      '100 tablets at 50 mg is 5,000 mg of oxandrolone. At {price}, that is {perMg} per milligram, computed from the label.',
      'Check that both fields are filled in on your pouch, and that it was sealed when it reached you. Our {link} covers the other signs to look for, and what to do if something does not add up.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'anavar-50-pharmaqo': {
    packMg: 3000,
    paragraphs: [
      'Pharmaqo’s Anavar 50 is a green foil pouch printed “Anavar 50 (Oxandrolone), 50MG X 60 TABLETS”, with “Store below 30°”, “Protect from light” and “Do not refrigerate”, and a QR code marked “Scan me”.',
      'Sixty tablets of 50 mg is 3,000 mg, so at {price} the label works out to {perMg} per milligram.',
      'The same brand’s Anadrol 50 comes in an almost identical pouch, so read the compound name rather than going by colour. The front of the pouch shows no batch number or expiry date; look for both on the back of yours. Our {link} explains how to match a batch number to its test certificate.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'oxanabol-10-british-dragon': {
    packMg: 1000,
    paragraphs: [
      'British Dragon’s Oxanabol is oxandrolone in a red foil pouch printed “10 mg / tab”, “100 tabs” and “Oxanabol Tablets”, with storage at 20–25 °C (68–77 °F), protect from sunlight, keep away from children and for oral use only, and a QR code at the foot.',
      '100 tablets of 10 mg is 1,000 mg. At {price}, that is {perMg} per milligram, calculated from the label.',
      'Our photograph shows only the front of the pouch. The batch number and expiry date should be on the back or on the strips inside, and should match each other. Our {link} lists the other things to check on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'oxarow-50-crowx-labs': {
    packMg: 2500,
    paragraphs: [
      'Crowx Labs packs Oxarow in a white screw-top bottle: “Oxarow 50mg / 50 tabs” on the front, and on the side “Oxandrolone, each tablets contains 50 mg, for oral use only”. The side label also has a holographic scratch panel marked “Scrape query”.',
      '50 tablets at 50 mg is 2,500 mg; at {price} that is {perMg} per milligram, worked out from the label.',
      'Check the bottle for a batch number and expiry date, and that the seal under the cap is intact when it reaches you. Our {link} explains the warning signs on a pack, and why looking at the pack is not enough on its own.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'boldebull-200-bull-pharma': {
    checked: BULL_PHOTOS,
    paragraphs: [
      'Boldebull is Bull Pharma’s boldenone. Our photographs are Bull Pharma’s own pictures of its current packaging: the front of the box reads “Boldebull 200mg” and “Cont. Net. 10 ml.”, and the amber vial’s label reads “Boldebull”, “200 mg / 10 ml”, “For Intramuscular use only” and “EXP: 12/2027”. Neither names the ester.',
      'Our listing gives boldenone undecylenate at 200 mg/mL, for {price}. “200 mg / 10 ml” on the label does not say whether the 200 mg is per millilitre or for the whole vial, so we have not computed a price per milligram.',
      'The expiry in the picture is on the vial Bull Pharma photographed; yours carries its own. When it arrives, read the full strength line and the ester name on the vial, and check that its batch number and expiry date match the box. Our {link} covers what else to look at on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },
  /*
    The second fifty (2 December 2026): the product pages with the most Search Console
    impressions that had no note yet. Packs read from the photographs that day. The two
    semaglutide listings were skipped: their packs are labelled for laboratory research and not
    for human consumption, which a note would have to repeat.
  */

  'beltropin-100iu-hgh-injection-kit-beligas-pharmaceuticals': {
    checked: DECEMBER,
    packIu: 100,
    paragraphs: [
      'This is the Beltropin kit from Beligas Pharmaceuticals, photographed close up: the carton reads “Beltropin Human Growth Hormone”, “10x10 IU Vials of Somatropin” and “191 amino acid sequence, rDNA origin for injection”, and the ten vials in the tray above it carry white flip-off caps and the address www.beligas.org on each label.',
      'Ten vials at 10 IU is 100 IU, so at {price} the kit works out to {perIu} per IU, from the figures printed on the carton.',
      'When the kit arrives, the batch number and expiry date on the carton should match every vial. Our {link} covers what to check on a growth hormone kit.',
    ],
    link: { href: GUIDE.hgh, text: 'growth hormone guide' },
  },

  'tp-100-intex-pharma': {
    checked: DECEMBER,
    packMg: 1000,
    paragraphs: [
      'TP 100 is Intex Pharma’s testosterone propionate. The vial and its carton both read “Intex TP-100” and “Testosterone Propionate 100mg/ml”, and the carton gives the volume as 10 ml.',
      '100 mg in each millilitre of a 10 ml vial is 1,000 mg, so at {price} it works out to {perMg} per milligram, calculated from the label.',
      'The side of the carton carries an ingredient statement too small to read in our photograph; on the pack you receive it should name testosterone propionate and the oil it is in. Check that the batch number and expiry date on the carton match the vial, and see our {link} for the other things a label should show.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeit steroids' },
  },

  'zoretanin-20-mg-drogsan': {
    checked: DECEMBER,
    packMg: 600,
    paragraphs: [
      'Zoretanin is isotretinoin from Drogsan, and the carton in our photograph is printed in Turkish: “Zoretanin 20 mg Yumuşak Jelatin Kapsül” (soft gelatin capsule), “İzotretinoin”, “Ağızdan alınır” (taken by mouth) and “30 Kapsül”.',
      'Thirty capsules of 20 mg is 600 mg in the box, so at {price} that is {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton match those on the blister strips inside. Our {link} goes through the checks that apply to any pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'clomimed-50-deus-medical': {
    checked: DECEMBER,
    packMg: 2500,
    paragraphs: [
      'Clomimed 50 is clomiphene citrate from Deus Medical. The carton reads “Clomiphene citrate 50 mg/tab”, and a small panel on its face adds “50 Tablets / x50 mg. For oral use. BP”, with a blister strip showing at the open end.',
      'Fifty tablets at 50 mg is 2,500 mg in the box, which at {price} is {perMg} per milligram, worked out from the carton.',
      'Check that the batch number and expiry date on the carton are repeated on each blister. Our {link} covers clomiphene with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  '4-test-250-omega-lab': {
    checked: DECEMBER,
    packMg: 2500,
    paragraphs: [
      '4 Test is Omega Lab’s four-ester testosterone blend. The vial label reads “250 mg/ml testosterone” and names the four esters, enanthate, propionate, cypionate and undecanoate, with a volume of 10 ml “for intramuscular injection”; the blue carton behind it repeats the name and strength.',
      'What the label we can see does not give is how much of each ester is in the 250 mg. A 10 ml vial at 250 mg/mL holds 2,500 mg in all, so at {price} it works out to {perMg} per milligram of the blend.',
      'On the vial you receive, look for the amount of each ester, and check that the batch number and expiry date match the carton. Our {link} lists the other warning signs.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'ment-e-100-intex-pharma': {
    checked: DECEMBER,
    packMg: 1000,
    paragraphs: [
      'Ment E 100 is Intex Pharma’s trestolone enanthate. It is filed with our trestolone acetate (MENT) listings, but the ester on the label is enanthate: vial and carton read “Intex MENT E-100” and “Trestolone Enanthate 100mg/ml”, and the carton gives 10 ml.',
      '10 ml at 100 mg/mL is 1,000 mg, so at {price} it comes to {perMg} per milligram, from the label.',
      'Intex also makes the acetate, listed as Ment 50, in a carton of the same design, so read the ester on yours. Check that the batch number and expiry date on the carton match the vial; our {link} explains how a batch number ties a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'supertest-400-omega-lab': {
    checked: DECEMBER,
    packMg: 4000,
    paragraphs: [
      'Supertest is Omega Lab’s testosterone blend at 400 mg/mL. The side of the red carton reads “Each vial contains: 400 mg/ml Testosterone Mix (Enanthate, Propionate, Cypionate, Undecanoate) total 10 ml. Intramuscular use only.”, with a batch number printed below, and the vial is marked “Vial 10ml”.',
      'A 10 ml vial at 400 mg/mL holds 4,000 mg, so at {price} it works out to {perMg} per milligram of the blend. The carton names the four esters but not how much of each.',
      'When it arrives, check that the batch number on the carton matches the vial, and that the QR code on the carton leads to Omega Lab’s own site. Our {link} covers the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'proviron-20-ryzen-pharmaceuticals': {
    checked: DECEMBER,
    packMg: 1000,
    paragraphs: [
      'Proviron 20 is mesterolone from Ryzen Pharmaceuticals. Our picture is a rendered image of the carton rather than a photograph of a pack: it reads “Proviron 20mg”, “Mesterolone”, “For oral application only” and, in the top corner, “2 x 25 tablets” and “Rx only”.',
      'Two strips of 25 is 50 tablets, or 1,000 mg at 20 mg each, so at {price} the box works out to {perMg} per milligram, from the carton’s figures.',
      'The batch number and expiry date should be printed on the carton you receive and repeated on both blister strips. Our {link} explains why a pack without them is a warning sign.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'trestolone-e-100-deus-medical': {
    checked: DECEMBER,
    packMg: 1000,
    paragraphs: [
      'Trestolone E 100 is trestolone enanthate from Deus Medical. The carton reads “Trestolone Enanthate 100 mg/ml”, and the small panel on its face says “10 Ampoules / x 1 ml. Sterile Solution. For I.M. injection only. BP”. So the pack is ten 1 ml glass ampoules, not the vial our listing describes.',
      'Ten ampoules of 100 mg is 1,000 mg, so at {price} that is {perMg} per milligram, from the carton.',
      'Ampoules are labelled one by one: check that each carries the same batch number and expiry date as the carton. Our {link} shows how that batch number ties to test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'viagra-100-pfizer': {
    checked: DECEMBER,
    packMg: 400,
    paragraphs: [
      'The carton in our photograph is Pfizer’s Viagra: “Viagra 100 mg film-coated tablets”, “Sildenafil” and “4 film-coated tablets”, with the four blue tablets in their blister beside it and a holographic Pfizer seal on the front.',
      'Four tablets of 100 mg is 400 mg, so at {price} the box works out to {perMg} per milligram, from the carton.',
      'Check that the hologram on the carton is intact, and that the batch number and expiry date on the carton match the blister. Our {link} goes through the checks that apply to any pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'primobolan-100-aslan-pharma': {
    checked: DECEMBER,
    packMg: 1000,
    paragraphs: [
      'Aslan Pharma’s Primobolan is methenolone enanthate. The vial label reads “Methenolone Enanthate 100mg/ml” and “10 ml for Intramuscular Use Only”, and the black-and-gold carton calls it a “10ml Multi-Dose Sterile Vial”. The carton also carries “Only for sale in U.S.A.”, a QR code headed “Scan me!” and the address www.be-aslan.com.',
      '10 ml at 100 mg/mL is 1,000 mg, so at {price} it works out to {perMg} per milligram, computed from the label.',
      'Scan the QR code, which should lead to Aslan Pharma’s own site, and check that the batch number and expiry date on the carton match the vial. Our {link} lists what else to look for.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'winstrol-oral-50-dragon-pharma': {
    checked: DECEMBER,
    packMg: 5000,
    paragraphs: [
      'Winstrol Oral 50 from Dragon Pharma comes in a resealable foil pouch rather than a box. The pouch reads “Winstrol 50”, “Stanozolol”, “50 mg/tab” and “100 Tabs”, with “For oral use only”, storage at 20–25 °C (68–77 °F), and printed fields for the lot number and expiry date.',
      'A hundred tablets at 50 mg is 5,000 mg, so at {price} it works out to {perMg} per milligram, calculated from the pouch.',
      'Dragon Pharma’s injectable Winstrol is listed separately. With a pouch, the lot and expiry fields are the only identification on the pack, so check that both are filled in. Our {link} covers the rest.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'aromasin-25-beligas-pharmaceuticals': {
    checked: DECEMBER,
    packMg: 1250,
    paragraphs: [
      'Beligas Pharmaceuticals sells its exemestane as Supo-Aromasin, and that is the name on the carton in our photograph: “Supo-Aromasin”, “Exemestane”, “exemestane tablets USP”, “Exemestane 25mg/tab.” and “2 x 25 (50 tablets)”, with two blister strips beside it.',
      'Fifty tablets at 25 mg is 1,250 mg, so at {price} that is {perMg} per milligram, from the carton.',
      'The carton carries a QR code: check that it leads to Beligas’s own site, and that the batch number and expiry date on the carton appear on both strips. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anadrol-50-saxon-pharmaceuticals': {
    checked: DECEMBER,
    paragraphs: [
      'Saxon Pharmaceuticals’ Anadrol is oxymetholone. The carton reads “Anadrol”, “oxymetholone tablets USP”, “50mg” and “For Oral use only”, with a blister of white tablets standing behind it.',
      'The face we can see does not say how many tablets are in the box, so we have not worked out a price per milligram. We list it at {price}.',
      'The tablet count, the batch number and the expiry date should all be printed on the carton you receive, with the batch and expiry repeated on the blisters. Our {link} explains what it means when one is missing.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'clen-40-intex-pharma': {
    checked: DECEMBER,
    paragraphs: [
      'Intex Pharma’s Clen comes in a foil pouch reading “Intex Clen”, “Clenbuterol Hydrochloride 40mcg/Tablet” and “50 Tabs”. Note the unit: micrograms, not milligrams. Fifty tablets at 40 mcg is 2,000 mcg, or 2 mg, in the pouch.',
      'We list it at {price}. At so small an amount, a price per milligram would mislead more than help, so we have left it out.',
      'A pouch has no carton, so the lot number and expiry date printed on it are the pack’s only identification; check that both are there. Our {link} covers the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  '3-test-350-blend-nakon-medical': {
    checked: DECEMBER,
    packMg: 3500,
    paragraphs: [
      'Nakon Medical’s 3-Test 350 is a blend of three testosterone esters, and its label gives the amount of each: “Testosterone Cypionate 100mg, Testosterone Enanthate 200mg, Testosterone Propionate 50mg”, which add up to the 350 on the carton. The vial is marked “10ml vial”, “Sterile oily solution” and “For intramuscular injection only”.',
      '350 mg/mL in a 10 ml vial is 3,500 mg, so at {price} it works out to {perMg} per milligram of the blend.',
      'Nakon Medical’s 3-Test 400, listed separately, uses a different set of esters in a vial that looks the same, so read the ester list on yours. Check also that the batch number and expiry date on the carton match the vial. Our {link} covers the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  '3-test-400-blend-nakon-medical': {
    checked: DECEMBER,
    packMg: 4000,
    paragraphs: [
      'Nakon Medical’s 3-Test 400 mixes three testosterone esters, and the label gives each: “Testosterone Cypionate 100mg, Testosterone Decanoate 200mg, Testosterone Enanthate 100mg”, which add up to the 400 on the carton. The vial reads “10ml vial” and “For intramuscular injection only”.',
      '400 mg/mL in 10 ml is 4,000 mg, so at {price} that is {perMg} per milligram of the blend.',
      'The 3-Test 350 from the same maker has propionate where this one has decanoate, and the two vials look alike, so read the ester list on yours. Check also that the batch number and expiry date match the carton. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'hcg-5000-intex-pharma': {
    checked: DECEMBER,
    packIu: 5000,
    paragraphs: [
      'Intex Pharma’s HCG is human chorionic gonadotropin at 5,000 IU. Our photograph shows the carton (“HCG”, “Human Chorionic Gonadotropin”, “5000iu”, “IM use only”), a small vial labelled “HCG 5000iu”, and a glass ampoule marked “water for injections”.',
      'At {price} for the pack, that is {perIu} per IU, from the label.',
      'Check that the batch number and expiry date on the carton match the vial. Our {link} covers HCG with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'oxy-50-nakon-medical': {
    checked: DECEMBER,
    packMg: 2500,
    paragraphs: [
      'Oxy 50 is Nakon Medical’s oxymetholone. The carton reads “Oxy” and “Oxymetholone 50mg” and, on its side, “2 x 25 Tablets” and “For oral use only”; the blister strips in the photograph have the Nakon Medical name printed across the foil.',
      'Fifty tablets at 50 mg is 2,500 mg in the box, so at {price} it works out to {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton are repeated on both strips. Our {link} explains the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'viagros-100-driada-medical': {
    checked: DECEMBER,
    paragraphs: [
      'Viagros is sildenafil from Driada Medical. Its carton is mostly illustration: a pencil-drawn horned figure above the words “Driada Medical”, “Viagros” and “Sildenafil”.',
      'The face we can see gives neither the strength nor the number of tablets. The 100 mg in our listing is therefore ours, not the photograph’s, and we have left out a price per milligram. We list it at {price}.',
      'Both details should be printed on the pack you receive, with a batch number and expiry date that are repeated on the blister inside. If any of them is missing, our {link} explains why that matters.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'oxandrolone-10-hemi-pharma': {
    checked: DECEMBER,
    packMg: 1000,
    paragraphs: [
      'Hemi Pharma’s oxandrolone comes in a green and blue resealable pouch reading “Oxandrolone 10mg/tab”, “100 tablets” and “For oral use only”, with www.hemipharma.com at the foot.',
      'A hundred tablets at 10 mg is 1,000 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'A pouch has no carton, so look for a printed batch number and expiry date on the pouch itself; the face in our photograph shows neither. Our {link} covers what a pack should state.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'qomatropin-100-pharmaqo': {
    checked: DECEMBER,
    packMg: 33,
    packIu: 100,
    paragraphs: [
      'Qomatropin is Pharmaqo’s somatropin. The long carton in our photograph reads “Somatropin (rDNA origin) for Injection” and “Each Carton Contains 10 vials of Somatropin 3.3 mg/vial - 10 i.u/vial”, with the ten blue-capped vials laid out in front of it.',
      'Ten vials of 10 IU is the 100 IU in our listing, or 33 mg by the label’s own figures. At {price}, that is {perIu} per IU, or {perMg} per milligram.',
      'The carton carries its own warning, “Please verify this product before use to ensure its authenticity”, with a QR code and www.pharmaqolabs.to. Do that, and check that the batch number on the carton matches every vial. Our {link} explains IU, milligrams and the different kinds of kit.',
    ],
    link: { href: GUIDE.hgh, text: 'growth hormone guide' },
  },

  'tren-e-200-intex-pharma': {
    checked: DECEMBER,
    packMg: 2000,
    paragraphs: [
      'Tren E 200 is Intex Pharma’s trenbolone enanthate. The vial and carton read “Intex Tren E-200” and “Trenbolone Enanthate 200mg/ml”, and the carton gives 10 ml.',
      '10 ml at 200 mg/mL is 2,000 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'Intex also makes Tren Ace 100, the acetate, listed separately, so read the ester on yours, and check that the batch number and expiry date on the carton match the vial. Our {link} sets out how the trenbolone esters differ.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'aromasin-25-intex-pharma': {
    checked: DECEMBER,
    packMg: 1250,
    paragraphs: [
      'Intex Pharma packs its exemestane in a foil pouch: “Intex Aromasin”, “Exemestane 25mg/tablet”, “50 Tabs”.',
      'Fifty tablets at 25 mg is 1,250 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'With no carton or blister, the lot number and expiry date printed on the pouch are its only identification; check that both are there. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'dynabol-50-beligas-pharmaceuticals': {
    checked: DECEMBER,
    packMg: 5000,
    paragraphs: [
      'Beligas Pharmaceuticals sells this methandienone as Pro-Dynabol Extra. The carton reads “Pro-Dynabol”, “Methandienone tablets USP”, “Methandienone 50mg/tab.” and “2 x 50 (100 tablets)”, with two long blister strips beside it.',
      'A hundred tablets at 50 mg is 5,000 mg, so at {price} that is {perMg} per milligram, from the carton.',
      'Beligas sells a 20 mg version in an almost identical carton, listed separately as Dynabol 20, so read the strength line on yours. Check also that the batch number and expiry date appear on both strips. Our {link} covers the rest.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'bulk-500-intex-pharma': {
    checked: DECEMBER,
    paragraphs: [
      'Bulk 500 is an Intex Pharma blend, filed under Blends. The vial and carton read “Intex Bulk-500” and “Bulk Mix 500mg/ml”, and the carton gives 10 ml.',
      'What goes into the mix is printed on the side of the carton, in type too small to read in our photograph, so we have not said what it contains or worked out a price per milligram. We list it at {price}.',
      'That side panel is the first thing to read on arrival: it should name each compound and its amount per millilitre, and the amounts should add up to 500. Check too that the batch number and expiry date match the vial. Our {link} covers the other warning signs.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anabold-25-omega-lab': {
    checked: DECEMBER,
    paragraphs: [
      'We list Anabold 25 from Omega Lab as a methandienone tablet, but the pack in our photograph is an injectable: a 10 ml vial labelled “Anabold”, “25 mg/ml Methandienone” and “for intramuscular injection”, in front of a pink carton reading “Methandienone 25 mg/ml” and “Vial 10ml”.',
      'Until our listing and the photograph agree, we have not worked out a price per milligram. We list it at {price}; ask us on Telegram or WhatsApp which form will be sent before you order.',
      'Whichever arrives, check that the batch number and expiry date on the carton match the vial or blister inside. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'sus-250-intex-pharma': {
    checked: DECEMBER,
    paragraphs: [
      'Sus 250 is Intex Pharma’s version of the Sustanon blend. The vial and carton read “Intex Sus-250” and “Sustanon 250mg/ml”, and the carton gives 10 ml.',
      'The side of the carton lists the esters and their amounts, but the print is too small to read in our photograph, so we have not stated them or worked out a price per milligram. We list it at {price}.',
      'On arrival, read that panel: it should name each testosterone ester and its amount per millilitre, adding up to 250. Check also the batch number and expiry date against the vial. Our {link} covers the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'dynabol-20-beligas-pharmaceuticals': {
    checked: DECEMBER,
    packMg: 2000,
    paragraphs: [
      'Dynabol 20 is the 20 mg Pro-Dynabol Extra from Beligas Pharmaceuticals. The carton reads “Pro-Dynabol”, “Methandienone tablets USP”, “Methandienone 20mg/tab.” and “2 x 50 (100 tablets)”.',
      'A hundred tablets at 20 mg is 2,000 mg, so at {price} it comes to {perMg} per milligram, from the carton.',
      'The 50 mg version comes in an almost identical carton and is listed separately as Dynabol 50, so check the strength line on yours, and that the batch number and expiry date appear on both strips. Our {link} covers the rest.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'turimed-10-deus-medical': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'Turimed 10 is Deus Medical’s Turinabol. The carton reads “4-Chlorodehydromethyltestosterone 10 mg/tab”, and the small panel on its face “50 Tablets / x10 mg. For oral use. BP”.',
      'Fifty tablets at 10 mg is 500 mg, so at {price} that is {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton are repeated on the blister. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'tamoxifen-10-deva': {
    checked: DECEMBER,
    packMg: 300,
    paragraphs: [
      'This is tamoxifen from Deva, in its Turkish carton: “Tamoxifen 10 mg Tablet”, “Tamoksifen sitrat” (tamoxifen citrate), “Ağızdan alınır” (taken by mouth) and “30 Tablet”.',
      'Thirty tablets at 10 mg is 300 mg, so at {price} it works out to {perMg} per milligram, from the carton.',
      'The end of the carton carries a printed code panel; check that the batch number and expiry date there match the blister strips inside. Our {link} covers tamoxifen with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'stakos-150-driada-medical-testosterone': {
    checked: DECEMBER,
    paragraphs: [
      'Stakos is a Driada Medical injectable, filed under Testosterone Blends at 150 mg/mL. The vial label reads only “Driada Medical” and “Stakos”; the carton, drawn with a Greek helmet, adds “Mixture of short esters” and “Please use QR code to learn more about this product.”',
      'Neither shows the strength, the volume or which esters are in it, so the 150 mg/mL in our listing is ours, not the photograph’s, and we have not worked out a price per milligram. We list it at {price}.',
      'On the pack you receive, the label should name each ester and its amount. Scan the QR code on the carton, which should lead to Driada Medical’s own site. Our {link} covers the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'supermed-10-deus-medical': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'Supermed 10’s carton reads “Methyldrostanolone 10 mg/tab”: methyldrostanolone is the compound also called methasterone and best known as Superdrol, which is why it sits on our Superdrol page. The small panel on the carton face reads “50 Tablets / x10 mg. For oral use. BP”.',
      'Fifty tablets at 10 mg is 500 mg, so at {price} it works out to {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton match the blister. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'turinabol-10-mg-gomeisa-labs': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'Gomeisa Labs’ Turinabol carton reads “Turinabol”, “4-Chlorodehydromethyltestosterone”, “10mg” and “50 Tablets”, with “Produced by Gomeisa Labs / Montreal - Canada” along the bottom. The tablets in the photograph are round and red, in a clear blister.',
      'Fifty tablets at 10 mg is 500 mg, so at {price} it is {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton match the blister, and scan the QR code on the carton’s top. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'supertest-450-ultima-pharma': {
    checked: DECEMBER,
    packMg: 4500,
    paragraphs: [
      'Ultima-SuperTest 450 is a five-ester testosterone blend, and its label gives every amount: “Each ml contains: Testosterone Acetate USP 32mg, Testosterone Decanoate USP 147mg, Testosterone Propionate USP 73mg, Testosterone Cypionate USP 125mg, Testosterone Phenylpropionate USP 73mg”, in an oil base. The five add up to exactly 450.',
      'The carton gives 10 ml of “sterile oily solution”, so the vial holds 4,500 mg; at {price} that is {perMg} per milligram of the blend.',
      'Check that the batch number and expiry date on the carton match the vial. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anadrol-50-pharmaqo-us': {
    checked: DECEMBER,
    packMg: 3000,
    paragraphs: [
      'Pharmaqo’s Anadrol 50 comes in a green foil pouch: “Anadrol 50”, “(Oxymetholone)”, “50mg x 60 tablets”, with “Keep out of reach of children”, “Store below 30°”, “Protect from light” and “Do not refrigerate”, a QR code marked “Scan me” and www.pharmaqolabs.to.',
      'Sixty tablets at 50 mg is 3,000 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'Scan the QR code, which should lead to Pharmaqo’s own site, and check that the pouch carries a batch number and expiry date. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anastrazole-1-hemi-pharma': {
    checked: DECEMBER,
    packMg: 60,
    paragraphs: [
      'Hemi Pharma’s anastrozole comes in a resealable pouch, spelled the maker’s way: “Anastrazole 1mg/tab”, “60 tablets”, “For oral use only”, with www.hemipharma.to at the foot.',
      'Sixty tablets at 1 mg is 60 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'Look for a printed batch number and expiry date on the pouch; the face in our photograph shows neither. Our {link} covers anastrozole with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'testosterone-aq-50-pharmaqo-us': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'Testosterone AQ is testosterone with no ester, in water rather than oil. Pharmaqo’s label reads “10 ml Multiple Dose Vial”, “Testosterone-AQ 50”, “Testosterone Base”, “500 mg/10ml - Injectable Solution (50 mg/mL)” and “For intramuscular use only”, and its ingredient line ends “Benzyl Alcohol, Sterile Water”. The liquid in the photograph is white and cloudy rather than clear.',
      'The label’s own total is 500 mg, so at {price} it is {perMg} per milligram.',
      'Look for a batch number and expiry date on the vial, and on the carton if one comes with it; they should match. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'winstrol-50-dragon-pharma': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'This is Dragon Pharma’s injectable stanozolol. The vials in our photograph read “Winstrol Inj”, “Stanozolol”, “50 mg/ml” and “10 ml”, with “Store at 20 °C – 25 °C (68 °F – 77 °F). Protect from light. Keep away from children. For intramuscular use only.” and printed lot and expiry fields.',
      '10 ml at 50 mg/mL is 500 mg, so at {price} it is {perMg} per milligram, from the label.',
      'Dragon Pharma’s Winstrol 50 tablets are listed separately. Check that the lot and expiry fields on your vial are filled in. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'clenbutaxyl-40-kalpa-pharmaceuticals': {
    checked: DECEMBER,
    paragraphs: [
      'Clenbutaxyl is Kalpa Pharmaceuticals’ clenbuterol, in a foil pouch reading “Clenbuterol 40 mcg/tab” and “100 tabs”, with “Manufactured under license by Kalpa Pharmaceuticals” and a QR code. A hundred tablets at 40 micrograms is 4,000 mcg, or 4 mg, in the pouch.',
      'We list it at {price}. At so small an amount, a price per milligram would mislead more than help, so we have left it out.',
      'Scan the QR code, which should lead to Kalpa’s own site, and look for a batch number and expiry date on the pouch. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'clenbuterol-40-hilma-biocare': {
    checked: DECEMBER,
    paragraphs: [
      'Hilma Biocare’s clenbuterol comes as a bottle of tablets in a carton. The bottle reads “Clenbuterol HCL”, “40 MCG/TAB”, “50 tabs/bottle” and “For Oral Use Only”; the carton adds “Uncoated tablets”, “Rx only”, a hologram reading “100% Genuine” and “Manufactured: Hilma Biocare, India. Distributed: Rayn Pharmacy, Belgium”.',
      'One line on the carton does not fit: its side reads “For Intramuscular Use Only”, which is wrong for a tablet, while the bottle says oral. We list it at {price}; fifty tablets at 40 mcg is 2,000 mcg, or 2 mg.',
      'The carton tells you to find the security code on the label inside the box to check the product is authentic; do that when it arrives. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'cypionat-250-dragon-pharma': {
    checked: DECEMBER,
    packMg: 2500,
    paragraphs: [
      'Cypionat 250 is Dragon Pharma’s testosterone cypionate. The two vials in our photograph read “Cypionat 250”, “Testosterone Cypionate”, “250 mg/ml” and “10 ml”, with “Store at 20 °C – 25 °C (68 °F – 77 °F). Protect from light. Keep away from children. For intramuscular use only.” and printed lot and expiry fields.',
      '10 ml at 250 mg/mL is 2,500 mg, so at {price} that is {perMg} per milligram, from the label.',
      'Check that the lot and expiry fields on your vial are filled in. Our {link} shows how a lot number ties a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  '3trenabull-150-bull-pharma-trenbolone': {
    checked: BULL_PHOTOS,
    paragraphs: [
      'Our photograph of 3Trenabull is Bull Pharma’s own picture of the front of its current box: “Bull Pharma”, “3Trenabull 150mg” and “Cont. Net. 10 ml.”',
      'It does not show what the 150 mg is made of, or how much of each part, so we have not worked out a price per milligram. We list it at {price}.',
      'The label on the vial should list each compound and its amount per millilitre; read it first. Check also that the batch number and expiry date on the box match the vial. Our {link} sets out how the trenbolone esters differ.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'vigrande-100-zentiva': {
    checked: DECEMBER,
    packMg: 400,
    paragraphs: [
      'Vigrande is sildenafil from Zentiva, in a carton printed in Turkish: “Vigrande 100mg film tablet”, “4 film tablet” and “Sildenafil”, with a holographic seal and Braille on the front.',
      'The carton also carries a warning, “Nitrat içeren ilaçlarla birlikte kullanılmamalıdır”: it must not be taken together with medicines that contain nitrates. It refers you to the leaflet for more.',
      'Four tablets of 100 mg is 400 mg, so at {price} that is {perMg} per milligram, from the carton. Check that the hologram is intact and that the batch number and expiry date on the carton match the blister. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'nd-300-intex-pharma': {
    checked: DECEMBER,
    packMg: 3000,
    paragraphs: [
      'ND 300 is Intex Pharma’s nandrolone decanoate. The vial and carton read “Intex ND-300” and “Nandrolone Decanoate 300mg/ml”, and the carton gives 10 ml.',
      '10 ml at 300 mg/mL is 3,000 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'Check that the batch number and expiry date on the carton match the vial. Our {link} compares the decanoate and phenylpropionate listings we stock.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'dbol-25-nakon-medical': {
    checked: DECEMBER,
    packMg: 1250,
    paragraphs: [
      'Nakon Medical’s Dbol 25 is methandienone. The carton reads “Dbol” and “Methandienone 25mg” and, on its side, “2 x 25 Tablets” and “For oral use only”, with the Nakon name printed across the blister foil.',
      'Fifty tablets at 25 mg is 1,250 mg, so at {price} it is {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton appear on both strips. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'testolone-rad-140-xt-labs': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'Testolone is XT Labs’ name for RAD-140. The cartons and the brown bottle in our photograph read “Testolone”, “10mg Tablet”, “RAD-140”, “For oral use only” and “Content: 50 Tablets”.',
      'Our listing gives no strength; the label does: 10 mg a tablet, 500 mg in the bottle. At {price} that is {perMg} per milligram, from the label.',
      'Check that the bottle and the carton carry the same batch number and expiry date. Our {link} sets out how the FDA, WADA and Australia’s TGA treat SARMs.',
    ],
    link: { href: GUIDE.sarms, text: 'article on whether SARMs are legal' },
  },

  'ment-50-intex-pharma': {
    checked: DECEMBER,
    packMg: 500,
    paragraphs: [
      'Ment 50 is Intex Pharma’s trestolone acetate, the compound our catalogue files as MENT. Vial and carton read “Intex MENT-50” and “Trestolone Acetate 50mg/ml”, and the carton gives 10 ml.',
      '10 ml at 50 mg/mL is 500 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'Intex also makes a trestolone enanthate, listed as Ment E 100, in a carton of the same design, so read the ester on yours. Check the batch number and expiry date against the vial. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'stanozolol-50-nakon-medical': {
    checked: DECEMBER,
    paragraphs: [
      'This is Nakon Medical’s injectable stanozolol. The vial and carton read “Stanozolol” and “Stanozolol Suspension 50mg”; the vial is marked “10ml vial” and “For intramuscular injection only”, and the carton “1 vial”.',
      'The label gives “50mg” without saying per millilitre, so we have not worked out a total for the vial or a price per milligram; our listing gives 50 mg/mL. We list it at {price}.',
      'On arrival, check that the label states the strength per millilitre, and that the batch number and expiry date on the carton match the vial. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  /*
    The third batch (8 December 2026): Testosterone E 300 (Pharmaqo US), which Search Console
    lists as crawled but not indexed, then the product pages with the most Search Console
    impressions in the 1 December export that had no note yet. Packs read from the photographs
    that day. Skipped because their packs say "for laboratory research" or "not for human
    consumption": HCG 5000 (Pharmaqo US), TB-500 (Deus Medical) and Follistion 344 (Ultima).
    Also skipped: the second 3Trenabull 150 listing, which shares its photograph with the one
    that has a note. On 11 December 2026 the listing errors these packs showed were corrected in
    the database (ampoules, tablets, Stenabolic's maker, Evimed and RIP 400 re-filed), and the
    notes that had pointed them out were re-worded.
  */

  'testosterone-e-300-pharmaqo-us': {
    checked: DECEMBER_8,
    packMg: 3000,
    paragraphs: [
      'Testosterone E 300 is Pharmaqo US’s testosterone enanthate. Our picture is a rendered image of the vial rather than a photograph of a pack, and its label reads “10 ml Multiple Dose Vial”, “Testosterone Enanthate” and “3,000 mg/ 10ml - Injectable Solution (300 mg/mL)”, over a red “For intramuscular use only”.',
      'The label also lists each millilitre’s contents: “Testosterone Enanthate 300mg. Benzyl Alcohol, Benzyl Benzoate, USP Grade Carrier Oil.” On the label’s own total of 3,000 mg, the vial works out at {perMg} per milligram for {price}.',
      'A rendered image shows no batch number or expiry date, so look for both on the vial you receive, and on its box if it comes with one. Our {link} covers what to check on an enanthate vial.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'masteron-100-beligas-pharmaceuticals': {
    checked: DECEMBER_8,
    packMg: 1000,
    paragraphs: [
      'We list Masteron 100 under Drostanolone, and the pack names the ester. Beligas calls it “Propha® Masteron”, and the carton reads “drostanolone propionate injection, USP”, “100 mg/mL” and “One 10 mL vial Multiple-Dose”, with “For intramuscular use only” and “Rx only”.',
      'A 10 mL vial at 100 mg/mL holds 1,000 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'The side of the carton names Beligas Pharmaceuticals, Division of Frontière Médicale, “Formulated in Belgium” and “Manufactured in India”, beside a QR code and www.beligas.org. Check that the batch number and expiry date on the carton match the vial; our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anastrozole-1-hilma-biocare': {
    checked: DECEMBER_8,
    packMg: 50,
    paragraphs: [
      'Hilma Biocare’s anastrozole comes as uncoated tablets in a bottle. The carton reads “Anastrozole”, “Uncoated tablets”, “1 MG/TAB” and “50 TABS / BOTTLE”, and the bottle repeats “1 MG/TAB” and “50 tabs/bottle” with “For Oral Use Only”.',
      'Fifty tablets at 1 mg is 50 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'The carton carries a “100% Genuine” hologram and a panel telling you to find the security code on the label inside the box to check the product is authentic. Check that the batch number and expiry date match the bottle. Our {link} covers anastrozole with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'cypilos-250-driada-medical': {
    checked: DECEMBER_8,
    paragraphs: [
      'Cypilos is Driada Medical’s testosterone cypionate. The grey carton reads “Cypilos” over “Testosterone Cypionate”, beneath a drawn helmet and Driada’s red logo, and the vial carries the Driada name and “Cypilos”.',
      'Neither the vial nor the face of the carton in our photograph shows a strength or a volume. The 250 mg/mL is from our listing, so we have not worked out a price per milligram; we list it at {price}.',
      'The side of the carton has a QR code with “Please use QR code to learn more about this product” and DriadaMedical.com. When yours arrives, check that the label states the strength per millilitre and that its batch number and expiry date match the carton. Our {link} explains how a batch number ties a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'rip-400-intex-pharma': {
    checked: DECEMBER_8,
    packMg: 4000,
    paragraphs: [
      'RIP 400 is a blend, not a single compound, which is why we file it with the other blends. The vial and carton read “Intex RIP-400” and “Rip Mix 400mg/ml”, and the carton gives 10 ml.',
      'The side of the carton lists what each millilitre contains, but in our picture that print is too small to read with confidence, so we cannot name the compounds or their amounts here. 10 ml at 400 mg/ml is 4,000 mg of the blend, which at {price} is {perMg} per milligram.',
      'On the vial you receive, read the list of contents, check that the amounts add up to 400 mg/ml, and check that the batch number and expiry date match the carton. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'promix-150-hutech-labs': {
    checked: DECEMBER_8,
    paragraphs: [
      'ProMix is Hutech Labs’ three-part blend, which we list under Blends at 150 mg/mL. The vial label in our photograph lists “Trenbolone Acetate”, then “Drostanolone Prop…” and “Testosterone Prop…”, with “10ML Sterile Multiple…” and “For Intramuscular Use” below.',
      'The picture is cropped at the right, which cuts off the end of every line, including the amount of each compound. So we have not worked out a total or a price per milligram; we list it at {price}.',
      'On arrival, read the full label: each compound should be named with its amount, and the amounts should add up to the total. Check that the vial carries a batch number and expiry date. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'stanozolol-50-hilma-biocare': {
    checked: DECEMBER_8,
    packMg: 500,
    paragraphs: [
      'Hilma Biocare’s stanozolol comes in glass ampoules. The carton reads “Stanozolol 50 mg/ml, 10 ampoules x 1 ml”, “Stanozolol Injection”, “500 mg set”, “Single Dose Ampoules, Sterile Solution” and “For Intramuscular Use Only, Rx Only”, with Braille on its face.',
      'Ten 1 ml ampoules at 50 mg/ml is the 500 mg the carton states, so at {price} it works out to {perMg} per milligram.',
      'The carton names Hilma BioCare, India, as the maker and Reyn Farmacie, Belgium, as the distributor. Check that the batch number and expiry date on the carton appear on each ampoule. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'mentolad-50-driada-medical': {
    checked: DECEMBER_8,
    paragraphs: [
      'Mentolad is Driada Medical’s trestolone acetate, the compound our catalogue files as MENT. Its grey carton reads “Mentolad” and “Trestolone Acetate” in orange under a drawn helmet, and the vial label carries Driada’s name and “Mentolad”.',
      'Our photograph shows no strength or volume on either. The 50 mg/mL is from our listing, so there is no price per milligram here; the listing price is {price}.',
      'Driada prints a QR code on the side of the carton with “Please use QR code to learn more about this product”. Scan it when yours arrives, and check that the vial gives the strength per millilitre and a batch number that matches the carton. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anastrabold-1-omega-lab': {
    checked: DECEMBER_8,
    packMg: 30,
    paragraphs: [
      'Anastrabold is Omega Lab’s anastrozole. The purple carton, patterned with the omega symbol, reads “Anastrabold 1 mg”, “Anastrozole” and “30 Tabs”.',
      'Thirty tablets at 1 mg is 30 mg, so at {price} it works out to {perMg} per milligram, from the carton.',
      'The face of the carton in our picture shows no batch number or expiry date; look for both on the pack you receive and on the blister inside. Our {link} covers anastrozole with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'andarine-25-intex-pharma': {
    checked: DECEMBER_8,
    packMg: 1500,
    paragraphs: [
      'Intex Pharma sells andarine in a resealable pouch: “Intex Andarine”, “S-4 25mg/tablet” and “60 Tabs”, with www.IntexPharma.com and www.IntexPharma.to at the foot.',
      'Sixty tablets at 25 mg is 1,500 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'The face of the pouch shows no batch number or expiry date, so look for them on the back of yours. Our {link} sets out how the FDA, WADA and Australia’s TGA treat SARMs.',
    ],
    link: { href: GUIDE.sarms, text: 'article on whether SARMs are legal' },
  },

  'sibutramine-20-dragon-pharma': {
    checked: DECEMBER_8,
    packMg: 2000,
    paragraphs: [
      'Dragon Pharma’s sibutramine comes in a foil pouch: “Sibutramine”, “Sibutramine Hydrochloride”, “20 mg/tab” and “100 Tabs”, with “For oral use only”, a storage range of 20–25 °C, “Protect from sunlight” and “Keep away from children”.',
      'One hundred tablets at 20 mg is 2,000 mg, so at {price} it is {perMg} per milligram, from the pouch.',
      'The lower right of the pouch carries a lot number and an expiry date, and www.dragon-pharma.com is printed at the foot. Check that yours has both. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'evimed-60-deus-medical': {
    checked: DECEMBER_8,
    paragraphs: [
      'Evimed 60 is Deus Medical’s raloxifene. The carton reads “Evimed 60” and “Raloxifene 60 mg/tab”, with “Rx” at the top, and a blister strip shows at its open end.',
      'A small panel on the face gives the tablet count, but it prints too small to read in our picture, so we have not worked out a total or a price per milligram; we list it at {price}.',
      'Check that the batch number and expiry date on the carton are repeated on the blisters. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'clomid-50-saxon-pharmaceuticals': {
    checked: DECEMBER_8,
    paragraphs: [
      'Saxon Pharmaceuticals’ Clomid comes in a carton that reads “Clomid”, “clomiphene tablets USP”, “50mg”, “For Oral use only” and “Active Formula”, with “Rx” in the corner. A blister strip of white tablets stands beside it in our photograph.',
      'The face of the carton does not give the number of tablets, so we have not worked out a price per milligram; we list it at {price}.',
      'Count the tablets in yours against what the carton states, and check that the batch number and expiry date match the blister. Our {link} covers clomiphene with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'tren-ace-100-intex-pharma': {
    checked: DECEMBER_8,
    packMg: 1000,
    paragraphs: [
      'Tren Ace 100 is Intex Pharma’s trenbolone acetate. The vial and carton read “Intex Tren Ace-100” and “Trenbolone Acetate 100mg/ml”, and the carton gives 10 ml.',
      '10 ml at 100 mg/ml is 1,000 mg, so at {price} it comes to {perMg} per milligram, from the label.',
      'Intex prints its other injectables in the same blue and grey design, so read the compound on yours, and check that the batch number and expiry date match the carton. Our {link} sets out how the acetate differs from the other trenbolone listings.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'anadrolus-50-driada-medical': {
    checked: DECEMBER_8,
    paragraphs: [
      'Anadrolus is Driada Medical’s oxymetholone. The tall carton reads “Anadrolus” and “Oxymetholone” in green beneath Driada’s logo, over a drawing of two armoured warriors, with loose white tablets beside it in our photograph.',
      'The face of the carton shows no strength or tablet count. The 50 mg a tablet is from our listing, so we have not worked out a price per milligram; the listing price is {price}.',
      'When it arrives, look for the strength, the count, a batch number and an expiry date on the carton and the blister inside. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'anavar-25-hutech-labs': {
    checked: DECEMBER_8,
    packMg: 2500,
    paragraphs: [
      'Hutech Labs’ Anavar comes in a foil pouch with a plain label: “Hutech Labs”, “Anavar”, “100 Tablets”, “25mg” and “Keep out of reach of children”. The pouch never names the compound; we list it as oxandrolone.',
      'One hundred tablets at 25 mg is 2,500 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'The pouch in our photograph is labelled “Batch No: 0587789”, “MFG Date: 04/2022” and “Exp Date: 04/2024”, and that expiry has passed. The pouch you receive carries its own batch number and dates, so check the expiry first. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'clomilad-25-driada-medical': {
    checked: DECEMBER_8,
    paragraphs: [
      'Clomilad is Driada Medical’s clomiphene citrate. The carton reads “Clomilad” and “Clomiphene Citrate” under Driada’s logo, at the foot of a grey drawing of two armoured warriors.',
      'It gives no strength or tablet count. The 25 mg a tablet is from our listing, so we have not worked out a price per milligram; we list it at {price}.',
      'Driada also makes Enclomilad, which is enclomiphene, so read the name on yours, and look for the strength, the count, a batch number and an expiry date on the carton and blister. Our {link} covers clomiphene with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'ghrp-6-hilma-biocare': {
    checked: DECEMBER_8,
    packMg: 10,
    paragraphs: [
      'Hilma Biocare’s GHRP-6 is a peptide supplied as powder. The vial and carton read “GHRP-6”, “Lyophilized powder for reconstitution”, “10 MG” and “Sterile solution for injection”, with “Rx only” on the carton.',
      'Our listing gives no strength; the label does, 10 mg in the vial. At {price} that is {perMg} per milligram, from the label.',
      'The carton carries a “100% Genuine” hologram and a panel telling you to find the security code on the label inside the box. It names Hilma Biocare, India, as the maker and Reyn Farmacie, Belgium, as the distributor. Our {link} explains how a batch number ties a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'dragontropin-hgh-100-iu-dragon-pharma': {
    checked: DECEMBER_8,
    paragraphs: [
      'Dragontropin is Dragon Pharma’s somatropin. Our picture is a rendered image of two vials whose labels read “Dragontropin” and “Somatropin”, and one adds “For intramuscular use only”.',
      'The rest of the label, including the strength of each vial, is too small to read in the picture. Our listing gives 100 IU for {price}, but we have not checked that against a label, so we have not worked out a price per IU.',
      'When it arrives, count the vials and read the IU on each label: together they should make the 100 IU listed, and each should carry the same batch number and expiry date as the box. Our {link} explains how IU and milligrams convert.',
    ],
    link: { href: GUIDE.hgh, text: 'growth hormone guide' },
  },

  'mastermed-e-200-deus-medical': {
    checked: DECEMBER_8,
    packMg: 2000,
    paragraphs: [
      'Mastermed E 200 is Deus Medical’s drostanolone enanthate, and it comes in ampoules. The carton reads “Mastermed E 200”, “Drostanolone Enanthate” and “200 mg/ml”, and a small panel adds “10 Ampoules / x 1 ml, Sterile Solution, For I.M. injection only, BP”.',
      'Ten 1 ml ampoules at 200 mg/ml is 2,000 mg, so at {price} it works out to {perMg} per milligram, from the carton.',
      'Our Drostanolone page also lists propionate versions, so read the ester on yours, and check that the batch number on each ampoule matches the carton. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'methanabol-10-british-dragon': {
    checked: DECEMBER_8,
    packMg: 1000,
    paragraphs: [
      'British Dragon’s Methanabol is methandienone in a red foil pouch: “Methanabol Tablets”, “Methandienone”, “10 MG / TAB” and “100 TABS”, with “Keep away from children” and “For oral use only”.',
      'One hundred tablets at 10 mg is 1,000 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'The pouch carries a QR code and www.british-dragon.com, and asks for storage at 20–25 °C away from sunlight. Scan the code and see where it leads, and look for a batch number and expiry date on the pouch you receive. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'stenabolic-10-unlisted-manufacturer': {
    checked: DECEMBER_8,
    packMg: 600,
    paragraphs: [
      'Stenabolic is the name SR-9009 is sold under. The pouch in our photograph is Intex Pharma’s: “Intex Stenabolic”, “SR-9009 10mg/tablet” and “60 Tabs”, with www.IntexPharma.com and www.IntexPharma.to.',
      'Sixty tablets at 10 mg is 600 mg, so at {price} it works out to {perMg} per milligram, from the pouch.',
      'Check the back of the pouch for a batch number and expiry date. We file SR-9009 with the SARMs, and our {link} sets out how the FDA, WADA and Australia’s TGA treat those.',
    ],
    link: { href: GUIDE.sarms, text: 'article on whether SARMs are legal' },
  },

  'equipoise-250-nakon-medical': {
    checked: DECEMBER_8,
    paragraphs: [
      'Nakon Medical’s Equipoise is boldenone undecylenate. The vial reads “Equipoise”, “Boldenone Undecylenate 250mg”, “10ml vial”, “Sterile oily solution” and “For intramuscular injection only”, and the carton “Equipoise 250”, “10ml” and “1 vial”.',
      'As on Nakon’s stanozolol, the label gives “250mg” without saying per millilitre, so we have not worked out a total for the vial or a price per milligram. Our listing gives 250 mg/mL, at {price}.',
      'On arrival, check that the label states the strength per millilitre, and that the batch number and expiry date on the carton match the vial. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'nolva-20-ultima-pharma': {
    checked: DECEMBER_8,
    packMg: 1000,
    paragraphs: [
      'Ultima-Nolva is Ultima Pharmaceuticals’ tamoxifen. The carton reads “Tamoxifen citrate 20 mg tablets U.S.P”, “2 x 25 Tablets” and “For oral use only”, and the two blister strips behind it are printed with the name, the composition and a storage line, “Store in a cool, dry place below 30C. Not to be refrigerated, protect from light.”',
      'Two strips of 25 is 50 tablets, or 1,000 mg at 20 mg each, so at {price} the box works out to {perMg} per milligram, from the carton.',
      'Check that each strip carries the same batch number and expiry date as the carton. Our {link} covers tamoxifen with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'beltropin-36iu-hgh-ezuse-injection-pen-beligas-pharmaceuticals': {
    checked: DECEMBER_8,
    packIu: 36,
    paragraphs: [
      'The Beltropin EZuse pen is Beligas’s somatropin, ready to use. The carton reads “Ready-to-use Pen Containing Powder and Solvent for Solution for Injection”, “Injected subcutaneously”, “1 Ready-to-Use Pen”, “EZuse 36 IU” and “12 mg/ml”, and the pen’s own label gives “36IU (12mg)/mL”.',
      'The pen holds 36 IU in all, so at {price} it works out to {perIu} per IU, from the carton.',
      'The carton names Beligas Pharmaceuticals, Division of Frontière Médicale, “Formulated in Belgium” and “Manufactured in India”, with a QR code and www.beligas.org. Check that the lot number and expiry date on the top of the carton match the pen. Our {link} explains how pens differ from kits and vials.',
    ],
    link: { href: GUIDE.hgh, text: 'growth hormone guide' },
  },

  'ostarine-10-bull-pharma': {
    checked: DECEMBER_8,
    paragraphs: [
      'This is Bull Pharma’s ostarine. Our photograph is a real picture of a small white tub with a black screw cap and a purple “Ostarine” label beside Bull Pharma’s bull.',
      'Only part of the label is in shot, and it shows no strength or count. The 10 mg a capsule is from our listing, so we have not worked out a price per milligram; we list it at {price}.',
      'When it arrives, read the whole label: it should give the strength, the count, a batch number and an expiry date. Our {link} sets out how the FDA, WADA and Australia’s TGA treat SARMs.',
    ],
    link: { href: GUIDE.sarms, text: 'article on whether SARMs are legal' },
  },

  'nolvarow-20-crowx-labs': {
    checked: DECEMBER_8,
    packMg: 1000,
    paragraphs: [
      'Nolvarow is Crowx Labs’ tamoxifen, in a white bottle that reads “Nolvarow”, “20mg / 50 tabs” and www.crowxlabs.com.',
      'Fifty tablets at 20 mg is 1,000 mg, so at {price} that is {perMg} per milligram, from the label.',
      'A second bottle lying behind it in our picture has a different label: “Nolvadex”, “Each tablets contains 20 mg” and “For oral use only”, with a hologram and a scratch-off “Scrape query” panel. This listing is for Nolvarow, so check the name on the bottle you receive, and its batch number and expiry date. Our {link} covers tamoxifen with the other medicines filed under post-cycle.',
    ],
    link: { href: GUIDE.pct, text: 'post-cycle therapy guide' },
  },

  'afilta-20-zentiva': {
    checked: DECEMBER_8,
    packMg: 80,
    paragraphs: [
      'Afilta is Zentiva’s tadalafil. The yellow carton reads “afilta 20 mg film tablet”, “Tadalafil” and “4 film tablet”, with a holographic Zentiva seal on its face.',
      'Four tablets at 20 mg is 80 mg, so at {price} that is {perMg} per milligram, from the carton.',
      'Check that the hologram is intact and that the batch number and expiry date on the carton match the blister. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'accutane-20-beligas-pharmaceuticals': {
    checked: DECEMBER_8,
    packMg: 2000,
    paragraphs: [
      'Our Accutane 20 is Beligas’s Iso-Accutane. The carton reads “Iso-Accutane”, “Isotretinoin”, “Isotretinoin tablets USP”, “Isotretinoin 20mg/tab.” and “2 x 50 (100 tablets)”, with “Extra” across the front and “Rx” at the top.',
      'The two blister strips in the photograph hold white tablets. One hundred at 20 mg is 2,000 mg, so at {price} it works out to {perMg} per milligram, from the carton.',
      'Check that the batch number and expiry date on the carton are repeated on both strips. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  /*
    The fourth batch, read on 28 December 2026: every listing on the testosterone enanthate,
    nandrolone and trenbolone pages that had no note yet. Google's December 2026 core update cut
    visits to those three pages while the guides they link to held.
  */

  'enan-250-ultima-pharma': {
    checked: DECEMBER_28,
    packMg: 2500,
    paragraphs: [
      'Ultima-Enan 250 is Ultima Pharma’s testosterone enanthate. The vial’s panel reads “Each ml contains: Testosterone Enanthate USP 250mg, Oil Base q.s.”, and the carton beside it gives “10 ml”, “Sterile oily solution” and “For intramuscular injection only”, under a blue stripe.',
      'Ten millilitres at 250 mg is 2,500 mg, so at {price} the vial comes to {perMg} per milligram, from the label.',
      'Ultima prints its 400 mg/ml enanthate on the same white carton with a red stripe instead of a blue one, so read the strength on yours rather than going by the box. Then compare the batch number and expiry date on carton and vial. Our {link} sets the enanthate listings side by side.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'enan-400-ultima-pharma': {
    checked: DECEMBER_28,
    packMg: 4000,
    paragraphs: [
      'Enan 400 is the stronger of Ultima Pharma’s two enanthate vials: “Ultima-Enan 400” and “Testosterone Enanthate 400mg/ml” on the front, and “Each ml contains: Testosterone Enanthate USP 400mg, Oil Base q.s.” on the panel. The carton, with a red stripe, reads “10 ml” and “Sterile oily solution”.',
      'That makes 4,000 mg in the vial, which at {price} is {perMg} per milligram on the label’s figures.',
      'Most of our enanthate listings are 250 or 300 mg/ml, and Ultima’s 250 comes in the same design with a blue stripe, so check that the figure on your vial says 400. Our {link} explains how to compare listings by strength and fill.',
    ],
    link: { href: GUIDE.testE, text: 'guide to buying testosterone enanthate' },
  },

  'enantat-250-hutech-labs': {
    checked: DECEMBER_28,
    paragraphs: [
      'We list this Hutech Labs vial as Enantat 250, but the label in our photograph names it “Test® E 25…”, the rest running off the edge of the picture. What we can read is an amber vial with a black and yellow label: “Hutech L…”, “Testosterone En…”, “10ML Sterile Multiple…”, “For Intramuscular Use…” and “Keep out of rea…”.',
      'The picture is small and shows one side of the label only, so it does not confirm the full strength, and we have not worked out a price per milligram. Our listing gives 250 mg/mL, at {price}.',
      'Turn the vial you receive and read the whole label: the name, the strength per millilitre, the 10 ml fill, a batch number and an expiry date should all be there. Our {link} lists what an enanthate label should state.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'fortebull-250-bull-pharma': {
    checked: DECEMBER_28,
    paragraphs: [
      'Fortebull is the testosterone enanthate we list from Bull Pharma. Our photograph is the front of the box: “Bull Pharma”, “Fortebull 250mg” and “Cont. Net. 10 ml.”, beside Bull Pharma’s charging bull, with a window showing the top of the vial and part of its label.',
      'Nothing on that face names the ester, and “250mg” on a 10 ml box does not say whether it is per millilitre or for the whole vial. Testosterone enanthate at 250 mg/mL is what our listing says, not the box, so we have not worked out a price per milligram; we list it at {price}.',
      'The vial’s own label should name testosterone enanthate and give its strength per millilitre, so read that before anything else. Then check that the batch number and expiry date on the box match the vial. Our {link} covers the other warning signs.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'super-test-e-400-ryzen-pharmaceuticals': {
    checked: DECEMBER_28,
    paragraphs: [
      'Ryzen Pharmaceuticals calls this one “Super Testosterone Enanthate”. Our picture is a rendered image rather than a photograph of a pack: a vial with a dark green band reading “Ryzen Pharmaceuticals”, “Super Testosterone Enanthate”, “400 MG” and “10ML Multiple Dose Vial”, beside a carton with the same name and “400 MG”.',
      'Neither says whether the 400 mg is per millilitre. Our listing gives 400 mg/mL, at which the vial would hold 4,000 mg, but because the label does not state it we have not put a price per milligram on the {price} it sells for.',
      'A rendered image carries no batch number or expiry date, so look for both on the vial you receive, along with a strength that says per millilitre. Our {link} explains why strength and fill are the two numbers to compare.',
    ],
    link: { href: GUIDE.testE, text: 'enanthate buying guide' },
  },

  'test-e-250-nakon-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Nakon Medical’s Test-E is labelled “Testosterone Enanthate 250mg”, with “10ml vial”, “Sterile oily solution” and “For intramuscular injection only” in small print beneath, on a teal and red label. The carton repeats “250” and “10ml” and says it holds one vial.',
      'The label gives 250 mg without saying per millilitre, so we have not worked out a price per milligram. Read with our listing’s 250 mg/mL, the vial would hold 2,500 mg; it is {price}.',
      'Nakon prints Test-E 400 in the same design with only the number changed, so check the strength on both the vial and the carton, and that their batch numbers and expiry dates match. Our {link} has both Nakon listings in its table.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'test-e-400-nakon-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Test-E 400 is the higher-strength Nakon Medical enanthate. The vial reads “Testosterone Enanthate 400mg” and “10ml vial”, and the box “400”, “10ml” and “1 vial”, in the same teal-and-red livery as the brand’s 250.',
      'As on the 250, the label does not say the 400 mg is per millilitre, so this note gives no price per milligram. Our listing has it at 400 mg/mL, which would be 4,000 mg in the vial, for {price}.',
      'The two Nakon vials differ by one number, which makes that number worth reading on arrival. Check also that the batch number on the vial matches the carton; our {link} explains how a batch number connects a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to certificates of analysis' },
  },

  'testabol-250-british-dragon': {
    checked: DECEMBER_28,
    paragraphs: [
      'Our picture of British Dragon’s Testabol is a rendered image of two red-and-silver vials, one standing and one on its side. The labels read “Testabol Enanthate” and “10 ML – VIAL”, with a QR code, the address www.british-dragon.com and “Store at 20°C – 25°C (68°F – 77°F). Protect from sunlight. Keep away from children.”',
      'Neither vial shows a strength. The 250 mg/mL is from our listing, not the picture, so we have not worked out a price per milligram. It is listed at {price}.',
      'On the vial you receive, the name testosterone enanthate and the strength per millilitre should both be printed, with a batch number and an expiry date. Our {link} explains what else to look for.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'testerow-300-crowx-labs': {
    checked: DECEMBER_28,
    packMg: 3000,
    paragraphs: [
      'TestErow is Crowx Labs’ testosterone enanthate. The front of the vial reads “Testerow”, “300MG / 1ML”, “10 ML” and “10ML Sterile Multidose Vial” above www.crowxlabs.com. A second vial lying behind it shows the side label: “Testosteron Enanthate” (spelled without the final e) and “Each vial contains 3000 mg for intramuscular injection”, beside a holographic “Scrape query” panel.',
      'The label does the arithmetic itself: 3,000 mg in the vial, which at {price} is {perMg} per milligram.',
      'Crowx’s Oxarow tablets carry the same scratch panel. Check that it is intact on yours, and that a batch number and expiry date are printed on the vial. Our {link} compares the enanthate listings by strength, fill and price.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'testo-enanthate-500-roid-plus': {
    checked: DECEMBER_28,
    paragraphs: [
      'Testo Enanthate 500 is listed under Roid Plus at 500 mg/mL. Its photograph is the same Roid Plus product shot we use for the 1250 enanthate and the cypionate listings: blue cartons with a silver cross, each holding five vials in a tray. On the nearest carton we can read “Roid Plus” and “5x5 ml”; the vials begin “Testo…”, and the rest of their print is too small to read.',
      'The picture cannot confirm the ester or the strength, and it does not show what one listing at {price} contains, a single vial or a carton of five. We have left the price per milligram out.',
      'When yours arrives, each vial should name testosterone enanthate, its strength per millilitre and its fill, with a batch number and expiry date that match the carton. Our {link} shows how that batch number connects a vial to a laboratory result.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'testobol-e-250-aslan-pharma': {
    checked: DECEMBER_28,
    packMg: 2500,
    paragraphs: [
      'Testobol E is Aslan Pharma’s testosterone enanthate, in black with gold stars and a lion’s head. The vial reads “Testosterone Enanthate 250mg/ml” and “10 ml for Intramuscular Use Only”, and the carton adds “10ml Multi-Dose Sterile Vial”, a QR code marked “Scan me!”, www.be-aslan.com and “Only for sale in U.S.A.”',
      '2,500 mg in the vial at {price} comes to {perMg} per milligram, from the label.',
      'The carton also carries a barcode. Neither it nor the QR code proves anything on its own, so compare the batch number and expiry date on the carton with the vial. Our {link} has Testobol E in its table with the other 250 mg/mL listings.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'testomed-e-250-deus-medical': {
    checked: DECEMBER_28,
    packMg: 2500,
    paragraphs: [
      'Testomed E 250 is Deus Medical’s testosterone enanthate, and it comes as ampoules rather than a vial. The carton reads “Testosterone Enanthate 250 mg/ml”, with a panel saying “10 Ampoules / x 1 ml. Sterile Solution. For I.M. injection only. BP”, and one ampoule stands in front of it.',
      'Ten 1 ml ampoules at 250 mg is 2,500 mg, so at {price} it works out to {perMg} per milligram, from the carton.',
      'The ampoule in our picture is printed with a batch code and the date 04/2019, the word before the date cut off. That is the ampoule in the photograph, not the stock we send: each of yours carries its own batch number and expiry date, which should match the carton, so check the expiry first. Our {link} puts it beside the other 250 mg/mL listings.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate buying guide' },
  },

  'testos-250-driada-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Testos is Driada Medical’s testosterone enanthate. The tall carton is mostly a grey pencil drawing of three figures grown into a tree, with “Driada Medical”, “Testos” and “Testosterone Enanthate” in red at the foot. Beside it stand two glass ampoules carrying only Driada’s red mark.',
      'So the pack in the photograph is ampoules, not the vial our listing describes, and nothing in the picture gives the strength or the number of ampoules. The 250 mg/mL is from our listing, not the pack, so there is no price per milligram here; it is {price}.',
      'On arrival, look for the strength, the ampoule count, a batch number and an expiry date on the carton, and for the same batch number on each ampoule. Our {link} explains why a missing strength matters.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'testosterone-e-300-pharmaqo': {
    checked: DECEMBER_28,
    packMg: 3000,
    paragraphs: [
      'This listing, under the maker name Pharmaqo, uses the same picture as our Testosterone E 300 from Pharmaqo US: a rendered vial with a purple cap, labelled “10 ml Multiple Dose Vial”, “Testosterone - E 300”, “Testosterone Enanthate” and “3,000 mg/ 10ml - Injectable Solution (300 mg/mL)”.',
      'The label gives each millilitre as testosterone enanthate 300 mg in benzyl alcohol, benzyl benzoate and carrier oil. On its total of 3,000 mg, {price} is {perMg} per milligram.',
      'Nothing on the label names the maker, so the picture cannot tell this listing from the Pharmaqo US one, which is priced differently. Look on the vial and box you receive for the maker’s name, a batch number and an expiry date. Our {link} lists both.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'testosterone-e-300-saxon-pharmaceuticals': {
    checked: DECEMBER_28,
    paragraphs: [
      'Saxon Pharmaceuticals labels this “Testosterone-E®”, “testosterone enanthate injection, USP”, “300 mg/mL”, on a dark glass vial with a blue label, a red caduceus, the SXP mark and www.saxonpharma.com. A blue box on the front reads “For intramuscular use only”.',
      'The side of the label, where the fill and the other details would be, is turned away from the camera, so the picture shows the strength but not how many millilitres the vial holds. We have not worked out a price per milligram; it is {price}.',
      'When it arrives, read that side panel: the volume, a batch number and an expiry date should be there. Our {link} explains why the fill matters as much as the strength when comparing listings.',
    ],
    link: { href: GUIDE.testE, text: 'guide to buying testosterone enanthate' },
  },

  'testosterone-enanthate-250-hilma-biocare': {
    checked: DECEMBER_28,
    packMg: 2500,
    paragraphs: [
      'Hilma Biocare’s testosterone enanthate reads “250 MG/ML” and “2,500 mg / 10 mL” on the vial, for intramuscular use only. The carton repeats the strength as a sterile solution for injection and names the maker as Hilma Biocare, India.',
      'On the label’s own total of 2,500 mg, {price} works out to {perMg} per milligram.',
      'Two things on the carton are there for checking: a holographic seal across the top, and a QR code beside the line “Find the security code on the label inside the box to check authenticity of the product.” Use both, and check that the batch number on the carton matches the vial. Our {link} covers what else to look for.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'testosterone-enanthate-300-hemi-pharma': {
    checked: DECEMBER_28,
    paragraphs: [
      'This is a photograph of a real Hemi Pharma vial, not a rendering. Its green flip-off cap and the metal seal under it are printed “Hemi Pharma”, and the label reads “…sterone Enanthate 300”, with “Hemi Pharma” repeated across it so often that parts of the text are hidden.',
      'The fill shows only as “…0ml”, and the strength does not say per millilitre, so we have not computed a price per milligram. Our listing gives 300 mg/mL, at {price}.',
      'Hemi Pharma’s Deca 300 has the same green cap and crowded label, so read the compound as well as the number. Check that the cap seal is unbroken and that a batch number and expiry date are printed. Our {link} has the enanthate listings in one table.',
    ],
    link: { href: GUIDE.testE, text: 'testosterone enanthate guide' },
  },

  'deca-250-nakon-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Nakon Medical’s Deca has an orange-and-red band where the brand’s testosterone vials have teal. It reads “Nandrolone Decanoate 250mg”, “10ml vial”, “Sterile oily solution” and “For intramuscular injection only”, and the carton repeats “250”, “10ml” and “1 vial”.',
      'Nowhere does it say the 250 mg is per millilitre, so we give no price per milligram for the {price} it sells at. At our listing’s 250 mg/mL the vial would hold 2,500 mg.',
      'Nakon’s Deca 500 is the same pack with a different number, so read the strength on yours, and match the batch number and expiry date between vial and carton. Our {link} has every nandrolone listing we stock in one table.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'deca-250-ultima-pharma': {
    checked: DECEMBER_28,
    packMg: 2500,
    paragraphs: [
      'Ultima-Deca 250 is nandrolone decanoate, “250mg/ml” on the front and, on the panel, “Each ml contains: Nandrolone Decanoate USP 250mg, Oil Base q.s.”. It is a 10 ml vial of sterile oily solution, in a white carton with a grey stripe.',
      '2,500 mg in the vial at {price} is {perMg} per milligram, worked out from the label.',
      'Ultima also sells a 500 mg/ml Deca, so check the figure on yours, and check that the carton and vial carry the same batch number and expiry date. Our {link} sets the decanoate listings beside the phenylpropionate ones.',
    ],
    link: { href: GUIDE.nandrolone, text: 'guide to nandrolone decanoate and NPP' },
  },

  'deca-300-beligas-pharmaceuticals': {
    checked: DECEMBER_28,
    packMg: 3000,
    paragraphs: [
      'Beligas prints this as “Deca® Durabolin”: “nandrolone decanoate injection, USP”, “300 mg/mL”, “One 10 mL vial Multiple-Dose”, for intramuscular use only, in a white carton with a purple top. The side panel reads “Beligas Pharmaceuticals, Division of Frontière Médicale, Formulated in Belgium, Manufactured in India”, above a QR code and www.beligas.org.',
      'That is 3,000 mg in the vial, so {price} works out to {perMg} per milligram, from the label.',
      '“Deca Durabolin” is the name Beligas prints, and the side panel says who made it. Check that the batch number and expiry date match between carton and vial. Our {link} explains where the Deca-Durabolin name comes from and what the licensed product contained.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'deca-300-hutech-labs': {
    checked: DECEMBER_28,
    paragraphs: [
      'Hutech Labs’ Deca 300 is a small amber vial with a black and blue label. Our photograph is only 270 pixels wide, and we can read “Hutech L…”, “Deca® 300”, “Nandrolone Deca…”, “Pharmaceutica…” and the start of “10ML Sterile Multi…”; the rest wraps out of view.',
      'That is enough to see the compound and the number 300, but not the units or the full fill line, so we have not worked out a price per milligram. Our listing has it at 300 mg/mL, for {price}.',
      'On arrival, the whole label should be legible: strength per millilitre, volume, batch number and expiry date. Hutech’s testosterone enanthate uses the same black label with a yellow band instead of blue, so read the compound too. Our {link} explains how a batch number links a vial to a lab report.',
    ],
    link: { href: GUIDE.certificate, text: 'certificate of analysis guide' },
  },

  'deca-500-beligas-pharmaceuticals': {
    checked: DECEMBER_28,
    packMg: 5000,
    paragraphs: [
      'This is the 500 mg/mL version of Beligas’s “Deca® Durabolin”, nandrolone decanoate injection USP, in one 10 mL multiple-dose vial. The carton and label swap the 300’s purple for maroon and add a maroon band under the strength; the side panel carries the same Beligas, Belgium and India lines and www.beligas.org.',
      '10 mL at 500 mg/mL is 5,000 mg, so at {price} it comes to {perMg} per milligram on the label’s figures.',
      'The 300 and the 500 look alike apart from the colour, so read the strength line on yours. Check also that the batch number and expiry date on the carton match the vial. Our {link} lists both Beligas strengths.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'deca-500-nakon-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Deca 500 from Nakon Medical has “Nandrolone Decanoate 500mg” and “10ml vial” on the label, and “500”, “10ml” and “1 vial” on the carton, in the orange band of the brand’s nandrolone.',
      'The label does not say per millilitre. Our listing reads the 500 as 500 mg/mL, which would mean 5,000 mg in the vial, but without that line on the label we have left the price per milligram out. It is {price}.',
      'It is twice the strength of Nakon’s Deca 250, which comes in the same pack, so the number is the thing to check, along with a batch number and expiry date that match the carton. Our {link} compares the nandrolone listings by strength and price.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone buying guide' },
  },

  'deca-durabolin-200-ryzen-pharmaceuticals': {
    checked: DECEMBER_28,
    paragraphs: [
      'Ryzen Pharmaceuticals’ picture is a rendered image of a vial and carton, both printed “Nandrolone Injection” and “200 MG” under a dark green band; the vial adds “10ML Multiple Dose Vial”.',
      'The label names nandrolone but not its ester. Our listing calls it Deca Durabolin and files it as nandrolone decanoate at 200 mg/mL, but the picture confirms neither the decanoate nor the strength per millilitre, so we have not worked out a price per milligram. It is {price}.',
      'Decanoate and phenylpropionate are different products, and Ryzen sells both, so check that the vial you receive names the ester, with a strength per millilitre, a batch number and an expiry date. Our {link} explains how the two esters differ.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'deca-durabolin-200-mg-gomeisa-labs': {
    checked: DECEMBER_28,
    packMg: 2000,
    paragraphs: [
      'Gomeisa Labs prints this as “Decadurabolin”: “Nandrolone Decanoate”, “200mg/ml” and “10 Ampoules of 1 ml”, produced by Gomeisa Labs, under a red top with white maple leaves. Glass ampoules marked with the maple leaf and the maker’s name stand in front of the carton.',
      'So it is ten 1 ml ampoules, not a vial, holding 2,000 mg between them. At {price} that is {perMg} per milligram, from the label.',
      'The side panel reads “Store in a cool dry place, where the temperature stays below 25 °C” and “Keep out of reach of children”, beside a QR code. Check that every ampoule carries the carton’s batch number and expiry date. Our {link} has a table of the nandrolone listings.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'decabold-200-omega-lab': {
    checked: DECEMBER_28,
    packMg: 2000,
    paragraphs: [
      'Omega Lab’s Decabold is nandrolone decanoate in a brown glass vial with a red cap and a yellow label: “Decabold”, “Nandrolone Decanoate 200 mg/ml”, “10 ml” and “for intramuscular injection”. The yellow carton behind it shows a row of warning pictograms and, along one edge, an “EXP” line too soft in our photograph to read.',
      'The label’s 200 mg in each of 10 ml makes 2,000 mg, so at {price} the vial is {perMg} per milligram.',
      'Omega Lab also sells a Decabold 300 in matching yellow, so check the strength on yours, and read the expiry date on both the carton and the vial. Our {link} lists both Decabold strengths with the other nandrolone listings.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'decabold-300-omega-lab': {
    checked: DECEMBER_28,
    packMg: 3000,
    paragraphs: [
      'Decabold 300 is Omega Lab’s stronger nandrolone decanoate: “300 mg/ml” on both the brown vial and the yellow carton, which also reads “Vial 10ml” under a large red omega. The carton’s side panel, small in our photograph, restates the contents and has a batch field above a QR code.',
      '3,000 mg in the vial at {price} comes to {perMg} per milligram, from the label.',
      'The 200 comes in the same yellow, so check that 300 is printed on both vial and carton, and that the batch number on the side of the carton matches the vial. Our {link} lists the other checks.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'decabull-300-bull-pharma': {
    checked: DECEMBER_28,
    paragraphs: [
      'Our photograph of Decabull is the front of Bull Pharma’s box: “Decabull 300mg” in red and black, “Cont. Net. 10 ml.”, and a window showing the top of the vial inside.',
      'The box does not name nandrolone or its ester, and “300mg” does not say per millilitre. Both come from our listing (nandrolone decanoate, 300 mg/mL), so this note gives no price per milligram; it is {price}.',
      'Read the vial’s own label first: it should name nandrolone decanoate and its strength per millilitre. Then match its batch number and expiry date with the box. Our {link} explains the difference between decanoate and phenylpropionate.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'decamed-250-deus-medical': {
    checked: DECEMBER_28,
    packMg: 2500,
    paragraphs: [
      'Decamed 250 is Deus Medical’s nandrolone decanoate, “250 mg/ml”, and the carton’s panel says “10 Ampoules / x 1 ml. Sterile Solution. For I.M. injection only. BP”: ten ampoules, not a vial.',
      'Ten at 250 mg is 2,500 mg, which at {price} is {perMg} per milligram, worked out from the carton.',
      'The ampoule standing in front of the carton is printed with a batch number and “Mfg. 04/2019”, and its expiry line is too blurred to read. It is the ampoule in the photograph; yours carry their own batch number and dates, which should match the carton, and the expiry is the first thing to check. Our {link} compares our nandrolone listings.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'decamed-pp-100-deus-medical': {
    checked: DECEMBER_28,
    packMg: 1000,
    paragraphs: [
      'Decamed PP 100 is Deus Medical’s phenylpropionate (NPP): “Nandrolone Phenylpropionate 100 mg/ml” and, like the brand’s decanoate, “10 Ampoules / x 1 ml”, sterile solution, for I.M. injection only.',
      'Ten 1 ml ampoules at 100 mg is 1,000 mg in the box. At {price}, that works out to {perMg} per milligram.',
      'Its carton is the same design as Decamed 250, the decanoate, so read the ester and the strength on yours. The ampoule in our picture is dated “Mfg. 04/2019”; yours should carry their own batch number and expiry date, matching the carton. Our {link} explains how NPP differs from the decanoate.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'decaplex-300-xt-labs': {
    checked: DECEMBER_28,
    packMg: 3000,
    paragraphs: [
      'DecaPlex comes from XT Labs as a red-capped 10 mL vial of nandrolone decanoate, “One Multiple Dose Vial” on the carton, which gives the strength as “300mg | mL”. Our photograph shows two cartons as well as the vial, so both sides are in view: one with the contents and warnings, the other with a QR code, a barcode and www.xt-labs.net.',
      '3,000 mg in the vial at {price} comes to {perMg} per milligram, on the label’s own figures.',
      'The vial itself says “300mg” without the “mL” the carton adds, so it is the carton that confirms the strength per millilitre. Check that its batch number and expiry date match the vial. Our {link} compares nandrolone listings by strength and pack.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'nandecos-200-driada-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Nandecos is Driada Medical’s nandrolone decanoate. The vial’s label reads only “Driada Medical” and “Nandecos”, and the carton, drawn with a Greek helmet, adds “Nandrolone Decanoate” and, beside a QR code, “Please use QR code to learn more about this product.”',
      'Neither shows a strength or a volume. The 200 mg/mL is from our listing, not the pack, so there is no price per milligram here; the listing is {price}.',
      'The strength and the fill should be printed somewhere on the pack you receive. If they are not on the vial or carton, use the QR code, as the carton asks, and check that it leads to Driada Medical’s own site. Our {link} explains why a pack with no strength on it deserves a closer look.',
    ],
    link: { href: GUIDE.counterfeit, text: 'guide to spotting counterfeits' },
  },

  'nanphenylos-100-driada-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Nanphenylos is the NPP in Driada Medical’s range: “Nandrolone Phenylpropionate” on the carton under the helmet drawing, and just the name and the maker on the vial.',
      'Like the brand’s Nandecos, the pack in the photograph gives no strength and no fill; the 100 mg/mL comes from our listing. We have not worked out a price per milligram, and it is {price}.',
      'Driada prints both of its nandrolone esters in the same helmet carton, so the ester is the line to check, followed by a strength per millilitre, a batch number and an expiry date. Our {link} explains how phenylpropionate and decanoate differ.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'npp-100-beligas-pharmaceuticals': {
    checked: DECEMBER_28,
    packMg: 1000,
    paragraphs: [
      'Beligas sells its nandrolone phenylpropionate as “Pheno® NPP”: nandrolone phenylpropionate injection USP, 100 mg/mL, in one 10 mL multiple-dose vial for intramuscular use. Our listing calls it Npp 100.',
      '10 mL at 100 mg/mL is 1,000 mg, so at {price} it works out to {perMg} per milligram, from the label.',
      'The carton shares the purple design of Beligas’s Deca Durabolin 300, so check that yours says Pheno NPP and 100 mg/mL, and that the batch number and expiry date match the vial. Our {link} explains the two nandrolone esters.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  'npp-100-ryzen-pharmaceuticals': {
    checked: DECEMBER_28,
    paragraphs: [
      'Ryzen Pharmaceuticals’ NPP is shown as a rendered vial and carton, printed “Nandrolone Phenylpropionate Injection” and “100 MG” in pink under a dark green band.',
      'Unlike the brand’s Deca Durabolin 200, this one names the ester. It does not say whether the 100 mg is per millilitre, and the small print on the vial is too small to read in our picture, so we have not computed a price per milligram. It is listed at {price}.',
      'A rendered image shows no batch number or expiry date, so look for both on the vial you receive, along with the fill. Our {link} explains how a batch number ties a vial to its test results.',
    ],
    link: { href: GUIDE.certificate, text: 'guide to reading a certificate of analysis' },
  },

  'npp-100-intex-pharma': {
    checked: DECEMBER_28,
    packMg: 1000,
    paragraphs: [
      'NPP 100 is Intex Pharma’s nandrolone phenylpropionate. The vial and carton read “Intex NPP-100”, the name in a holographic finish, and “Nandrolone Phenylpropionate 100mg/ml”; the carton gives 10 ml.',
      'That is 1,000 mg in the vial, or {perMg} per milligram at {price}, from the label.',
      'Intex’s ND 300, its nandrolone decanoate, comes in the same blue design, so read the ester on yours, and match the batch number and expiry date with the carton. Our {link} compares the two esters.',
    ],
    link: { href: GUIDE.nandrolone, text: 'nandrolone guide' },
  },

  '3-tren-150-nakon-medical-trenbolone': {
    checked: DECEMBER_28,
    paragraphs: [
      'Nakon Medical’s 3-Tren holds three trenbolone esters, and the label names each: “Trenbolone Acetate 50mg, Trenbolone Enanthate 50mg, Trenbolone Hexahydrobenzylcarbonate 50mg”. The vial reads “10ml vial”, and the carton “150”, “Contains”, “1 vial” and “10ml”.',
      'The three amounts add up to the carton’s 150, but neither says per millilitre, so we have not worked out a price per milligram. Our listing gives 150 mg/mL, at {price}.',
      'Deus Medical’s 3-Trenbomed 150 names the same three esters, in ampoules; this one is a single vial. Check that the batch number and expiry date match between carton and vial. Our {link} explains each of the three esters.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  '3-trenbomed-150-deus-medical-trenbolone': {
    checked: DECEMBER_28,
    packMg: 1500,
    paragraphs: [
      '3-Trenbomed 150 is Deus Medical’s mix of three trenbolone esters, which the carton lists at 50 mg/ml each: hexahydrobenzylcarbonate, enanthate and acetate. Its panel reads “10 Ampoules / x 1 ml”, so the pack is ten ampoules, not the vial our listing describes.',
      'Ten ampoules at 150 mg/ml come to 1,500 mg, and {price} to {perMg} per milligram of the mix, from the carton.',
      'The print on the ampoule in our picture is too small to read. On yours, check that each ampoule names the product and carries the carton’s batch number and expiry date. Our {link} sets out what each of the three esters is.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'hexos-75-driada-medical-trenbolone': {
    checked: DECEMBER_28,
    paragraphs: [
      'Hexos is Driada Medical’s trenbolone hexahydrobenzylcarbonate. The carton, under a Spartan helmet in grey wash, reads “Trenbolone Hexahydrobenzylcarbonate” in copper; the vial reads only “Driada Medical” and “Hexos”.',
      'Neither shows a strength or a fill. The 75 mg/mL is from our listing, so we have not worked out a price per milligram; it is {price}.',
      'The carton asks buyers to use its QR code to learn more about the product. Do that, check that the strength is printed on the pack, and match the batch number and expiry date between carton and vial. Our {link} lists the hexahydrobenzylcarbonate listings beside the acetate and enanthate.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'paramed-76-5-deus-medical': {
    checked: DECEMBER_28,
    packMg: 765,
    paragraphs: [
      'Paramed 76.5 is trenbolone hexahydrobenzylcarbonate from Deus Medical, “76.5 mg/ml” on the carton, in ten 1 ml ampoules: “10 Ampoules / x 1 ml. Sterile Solution. For I.M. injection only. BP”.',
      'Ten times 76.5 mg is 765 mg, so at {price} it comes to {perMg} per milligram.',
      'The ampoule in our photograph is printed “Mfg. 04/2019”, under a batch number and above an expiry line too blurred to read. The ones you receive carry their own; check the expiry first, then that every ampoule matches the carton. Our {link} explains the hexahydrobenzylcarbonate ester.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'paraplex-76-5-xt-labs': {
    checked: DECEMBER_28,
    packMg: 382.5,
    paragraphs: [
      'ParaPLex is XT Labs’ trenbolone hexahydrobenzylcarbonate, and the cartons in our photograph show it in ampoules: “Paraplex 76,5” with, in small print, “5 x 1ml Ampoules” of 76.5 mg each, and “5ml” in a red box. The back gives the content again, the maker, a warning block, www.xt-labs.net and fields for the batch number and expiry date.',
      'Five ampoules of 76.5 mg is 382.5 mg in the box, so at {price} that is {perMg} per milligram, from the carton. Paramed 76.5 from Deus is the same strength in a box of ten.',
      'Check that each ampoule carries the batch number and expiry date printed on the carton. Our {link} compares this listing with the other hexahydrobenzylcarbonate products.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },

  'tremilad-150-driada-medical': {
    checked: DECEMBER_28,
    paragraphs: [
      'Tremilad is Driada Medical’s “Mixed Trenbolone Esters”. The tall carton carries the same tree drawing as Driada’s Testos, with the name in copper at the foot, and the two glass ampoules beside it show Driada’s mark and nothing else we can read.',
      'The carton does not say which esters, in what amounts, or how many ampoules it holds, and the pack is ampoules, not the vial in our listing. The 150 mg/mL is our listing’s, not the pack’s, so there is no price per milligram; it is {price}.',
      'For a mix, the ester list is the first thing to read on arrival: each ester with its amount, adding up to the total. Then check that the ampoules carry the carton’s batch number and expiry date. Our {link} covers the other warning signs on a pack.',
    ],
    link: { href: GUIDE.counterfeit, text: 'counterfeit guide' },
  },

  'tren-100-ultima-pharma': {
    checked: DECEMBER_28,
    packMg: 1000,
    paragraphs: [
      'We list it as Tren 100, and Ultima Pharma’s label is more specific: “Ultima-Tren A 100”, “Trenbolone Acetate 100mg/ml”, and on the panel “Each ml contains: Trenbolone Acetate USP 100mg”. The carton gives 10 ml of sterile oily solution, for intramuscular injection only.',
      '1,000 mg in the vial at {price} is {perMg} per milligram, worked out from the label.',
      'Ultima’s MTren, on the same page, is a different compound from the same maker, so read the panel on yours, and check that the batch number and expiry date match. Our {link} sets out how the acetate differs from the other trenbolone esters.',
    ],
    link: { href: GUIDE.trenbolone, text: 'trenbolone guide' },
  },
};

/** A run of note text, or a link inside it. */
export type NoteSegment = string | { href: string; text: string };

export type RenderedNote = {
  /** Paragraphs, each a list of text runs and links. */
  paragraphs: NoteSegment[][];
  /** The whole note as one plain string, for the Product JSON-LD description. */
  text: string;
  /** ISO date the pack in the photograph was read. */
  checked: string;
};

const MONEY_TOKENS = /\{(price|perMg|perIu)\}/g;

/** "$0.015" or "$0.07" below ten cents, "$1.67" above; "about" when the shown figure is rounded. */
function perUnit(price: number, quantity: number): string {
  const value = price / quantity;
  const digits = value >= 0.1 ? 2 : 3;
  const shown = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(value);
  return Math.abs(Number(value.toFixed(digits)) - value) < 1e-9 ? shown : `about ${shown}`;
}

/**
 * The note for a product, with the live price filled in, or null when it has none.
 * Returns null too (and logs) when the note uses a figure it does not supply.
 */
export function productNote(slug: string, price: number): RenderedNote | null {
  const note = PRODUCT_NOTES[slug];
  if (!note) return null;

  const values: Record<string, string | null> = {
    price: formatPrice(price),
    perMg: note.packMg ? perUnit(price, note.packMg) : null,
    perIu: note.packIu ? perUnit(price, note.packIu) : null,
  };

  const missing = note.paragraphs
    .flatMap((p) => Array.from(p.matchAll(MONEY_TOKENS), (m) => m[1]))
    .filter((token) => !values[token]);
  if (missing.length > 0 || !Number.isFinite(price) || price <= 0) {
    console.error(`product note for ${slug} not shown: missing ${missing.join(', ') || 'price'}`);
    return null;
  }

  const fill = (text: string) => text.replace(MONEY_TOKENS, (_, token: string) => values[token] ?? '');
  const paragraphs = note.paragraphs.map((p) =>
    p
      .split('{link}')
      .flatMap<NoteSegment>((part, i) => (i === 0 ? [fill(part)] : [{ ...note.link }, fill(part)]))
      .filter((segment) => segment !== '')
  );
  const text = paragraphs
    .map((p) => p.map((segment) => (typeof segment === 'string' ? segment : segment.text)).join(''))
    .join(' ');

  return { paragraphs, text, checked: note.checked ?? NOTES_CHECKED };
}

/** Every slug that has a note. For checks and scripts; the page asks productNote(). */
export const NOTED_SLUGS = Object.keys(PRODUCT_NOTES);
