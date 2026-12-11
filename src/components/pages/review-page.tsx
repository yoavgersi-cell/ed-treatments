import type { Metadata } from "next";
import Link from "next/link";
import { Check, X, ArrowRight, Users, Clock, Shield, Star, ArrowBigUp, ArrowBigDown, MessageCircle } from "lucide-react";
import { getConfig } from "@/lib/config-store";
import { latestUpdate, NOINDEX_WL_REVIEW_SLUGS } from "@/lib/config";
import {
  type SiteContext,
  canonicalUrl,
  hubLink,
} from "@/lib/site-context";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProviderCta } from "@/components/provider-cta";
import { TrustpilotCarousel } from "@/components/trustpilot-carousel";
import { ExpertByline } from "@/components/expert-byline";
import { MedicalReviewBar } from "@/components/medical-review-bar";
import { pageReviewSchema } from "@/data/reviewers";
import { LastUpdated } from "@/components/last-updated";
import { PromoPopup } from "@/components/promo-popup";
import { resolvePromoPopup } from "@/lib/promo-popups";
import { TrustDisclosure } from "@/components/medical-sources";
import { SourcesMethodology } from "@/components/sources-methodology";
import { ProductCarousel } from "@/components/product-carousel";
import { PRODUCT_CATALOG } from "@/lib/product-catalog";
import { notFound } from "next/navigation";
import { REDDIT_COMMUNITY_FEEDBACK as REVIEW_COMMUNITY_FEEDBACK, RedditMark } from "@/components/reddit-community";
import { YoutubeReviewSection } from "@/components/youtube-review";
import { ReadableProse, enhanceArticleHtml } from "@/components/prose";
import { ProviderAudit } from "@/components/provider-audit";

// Per-provider SEO overrides, "is X legit?" trust blocks, and extra FAQs were a
// weight-loss-vertical feature (all keyed by WL provider slugs and, where used,
// gated to ctx.vertical === "weight-loss"). This single-vertical ED build keeps
// the maps empty and renders reviews from the ED config (src/lib/seeds/ed.ts):
// the "is X legit?" answer falls back to the review's own intro, and the FAQ
// list is built entirely from the review's researched content. Add an ED entry
// here only with real, verified figures.
const REVIEW_SEO_OVERRIDES: Record<string, { title: string; description: string }> = {
  quad: {
    title: "Quad by MEDVi Reviews 2026: Cost, Ingredients & Is It Legit?",
    description:
      "An honest, independent review of Quad by MEDVi - the compounded 4-in-1 dissolvable ED medication. What real users say, common complaints, what's in it, how much it costs per month, who it's best for, and whether it's legit and worth it in 2026.",
  },
  rexmd: {
    title: "Rex MD Reviews 2026: Cost, Ignite Gummy & Is It Legit?",
    description:
      "An honest, independent Rex MD review - the national men's-health brand with branded and generic Viagra & Cialis and its exclusive Ignite ED gummy. Real pricing, what users say, the subscription-billing complaints to know about, and whether it's legit and worth it in 2026.",
  },
  hone: {
    title: "Hone Health Reviews 2026: Cost, Lab Testing & Is It Legit?",
    description:
      "An honest, independent Hone Health review - the lab-first hormone and men's-health telehealth that treats ED with PDE5 pills and, when low testosterone is the cause, physician-guided TRT. Real pricing (blood test, membership, medication), its 4.8 Trustpilot record, the billing complaints to know about, and whether it's legit and worth it in 2026.",
  },
  rodeo: {
    title: "Rodeo Men's Health Reviews 2026: 4-in-1 Cost & Is It Legit?",
    description:
      "An honest, independent Rodeo Men's Health review - the compounded sublingual 4-in-1 ED formula (sildenafil, tadalafil, apomorphine and L-citrulline in one under-the-tongue dose). Real per-dose pricing, what the formula is, the compounded caveats, and whether it's legit and worth it in 2026.",
  },
  directmeds: {
    title: "DirectMeds (DirectMax) Review 2026: Cost & Is It Legit?",
    description:
      "An honest, independent DirectMeds review - its DirectMax is a compounded 3-in-1 rapid-dissolve ED tablet (sildenafil, tadalafil and apomorphine in one dose). Real per-dose cost, what's actually in it, the compounded caveats, who it's best for, and whether it's legit and worth it in 2026.",
  },
  rugiet: {
    title: "Rugiet Ready Review 2026: Cost, Ingredients & Is It Legit?",
    description:
      "An honest, independent Rugiet Ready review - the compounded 3-in-1 dissolvable troche (sildenafil, tadalafil and apomorphine in one customizable dose). Real cost, what's in it, the compounded caveats worth knowing, who it fits, and whether it's legit and worth it in 2026.",
  },
  hims: {
    title: "Hims ED Review 2026: Cost, Does It Work & Is It Legit?",
    description:
      "An honest, independent Hims ED review - the mainstream men's-health brand with generic and brand-name Viagra & Cialis, daily tadalafil and chewable hard mints. Real pricing from ~$2/dose, whether it works, the subscription-billing points to know, and whether it's legit and worth it in 2026.",
  },
};

const REVIEW_LEGIT: Record<string, { verdict: string; signals: string[] }> = {};

// Extra, query-shaped FAQs for high-demand branded sub-intents that Search
// Console shows driving thousands of impressions (ingredients, dosage, cost
// per month, "does it work", "is it safe", drops/liquid format). Specifics are
// deliberately hedged - Quad is a compounded product whose exact formula, dose
// and price are set at prescribing and vary, so we point to MEDVi to confirm
// rather than assert unverified figures. These feed the visible FAQ + FAQPage
// schema (featured-snippet / PAA eligible).
const REVIEW_EXTRA_FAQS: Record<string, { question: string; answer: string }[]> = {
  quad: [
    {
      question: "What is in Quad by MEDVi?",
      answer:
        "Quad by MEDVi is a compounded, multi-ingredient (\"4-in-1\") ED medication - it blends several active ingredients into a single dose rather than relying on one. Because it is compounded and prescription-only, the exact actives and strengths are determined by the prescribing clinician for your intake; confirm the specific formulation with MEDVi before starting.",
    },
    {
      question: "What is the Quad by MEDVi dosage?",
      answer:
        "There is no one-size-fits-all dose. As a compounded medication, Quad's strength and how often you take it are set by the licensed clinician who reviews your health questionnaire, and can be adjusted over time. Follow the dosing on your prescription and the guidance from MEDVi's providers rather than a generic dosage chart.",
    },
    {
      question: "How much does Quad by MEDVi cost per month?",
      answer:
        "Quad is billed as a monthly telehealth plan rather than a per-pill price, and compounded multi-ingredient programs typically cost more than a plain generic pill. Promotions and plan tiers change often, so treat any figure you see as approximate and confirm the current monthly cost on MEDVi's own site before subscribing.",
    },
    {
      question: "Is Quad by MEDVi a liquid, drops or dissolvable?",
      answer:
        "Quad is delivered in a fast-dissolving format rather than a traditional pill you swallow - which is why it's sometimes searched for as \"quad drops\" or \"quad liquid.\" The dissolvable format is a convenience for men who dislike swallowing tablets; the medication inside is still a prescription compound.",
    },
    {
      question: "Does Quad by MEDVi work?",
      answer:
        "For appropriate candidates, the active ingredients in compounded ED medications like Quad work the same way proven ED medicines do - by improving blood flow - and the multi-ingredient approach is aimed at men for whom a single standard pill underperformed. Individual results vary, and whether it's right for you is a licensed clinician's decision based on your health.",
    },
    {
      question: "Is Quad by MEDVi safe?",
      answer:
        "Compounded ED medications are used routinely for appropriate candidates when prescribed and monitored by a licensed clinician - but \"safe\" depends on that screening. Quad should never be combined with nitrate medications, and certain heart conditions and other drugs matter, which is exactly what MEDVi's provider review is for. Compounded products are not FDA-approved the way brand and generic pills are, so the clinician's sign-off is the key safeguard.",
    },
    {
      question: "Is Quad by MEDVi FDA-approved?",
      answer:
        "No. Quad is a compounded medication prepared by a compounding pharmacy, so it does not go through the FDA approval process that covers brand-name and generic drugs. That isn't unusual or illegal - compounding is long-established - but it's why a licensed clinician deciding whether it's appropriate for you does real safety work.",
    },
    {
      question: "What do real Quad by MEDVi reviews say?",
      answer:
        "Public feedback on Quad by MEDVi skews toward the convenience of the dissolvable format and the appeal of a multi-ingredient compound for men a single standard pill didn't fully help. As with any telehealth ED brand, the most useful reviews are the specific ones - onset, how it felt, billing clarity, and support responsiveness - rather than star averages. We weigh verified, detailed accounts over anonymous one-liners, and we treat a brand's own testimonials as marketing, not independent evidence. Because experiences vary with your health and dose, read reviews as directional and confirm the current plan and formulation with MEDVi.",
    },
    {
      question: "Are there common Quad by MEDVi complaints?",
      answer:
        "The recurring themes in ED-telehealth complaints generally - not unique to Quad - are subscription billing that's easier to start than to pause, promotional pricing that changes after the first order, and the fact that compounded products aren't FDA-approved the way brand and generic pills are. None of these make a provider illegitimate, but they're worth checking before you subscribe: read the cancellation terms, confirm the real monthly cost after any intro offer on MEDVi's own site, and make sure a licensed clinician has reviewed your health and current medications first.",
    },
  ],
  directmeds: [
    {
      question: "What is in DirectMeds DirectMax?",
      answer:
        "DirectMax is DirectMeds' compounded, 3-in-1 rapid-dissolve tablet that blends three active ingredients in a single dose - sildenafil and tadalafil (the two best-studied PDE5 inhibitors) plus apomorphine, which acts on arousal signaling in the brain rather than on blood flow alone. Because it is compounded and prescription-only, the exact strengths are set by the prescribing clinician for your intake; confirm the specific formulation with DirectMeds before starting.",
    },
    {
      question: "Does DirectMeds DirectMax work?",
      answer:
        "For appropriate candidates, the ingredients in DirectMax work through proven pathways - sildenafil and tadalafil improve blood flow, and apomorphine targets central arousal - and the multi-mechanism approach is aimed at men who wanted more than a single standard pill delivered. Individual results vary, and whether it's right for you is a licensed clinician's decision based on your health.",
    },
    {
      question: "How fast does DirectMax work?",
      answer:
        "DirectMax uses a rapid-dissolve sublingual format, which is designed to be absorbed faster than a tablet you swallow - part of its appeal for on-demand use. Actual onset varies by person and dose, so follow the guidance on your prescription rather than assuming a fixed timing.",
    },
    {
      question: "Is DirectMeds DirectMax FDA-approved and safe?",
      answer:
        "DirectMax is a compounded medication, so the finished product does not go through the FDA approval process that covers brand-name and generic drugs - though its individual active ingredients are well established. Compounded ED medications are used routinely for appropriate candidates when prescribed and monitored by a licensed clinician, which is exactly what the DirectMeds intake is for. It should never be combined with nitrate medications, and certain heart conditions and other drugs matter, so the clinician's review is the key safeguard.",
    },
    {
      question: "What do DirectMeds reviews say?",
      answer:
        "Public feedback on DirectMeds tends to focus on the convenience of the dissolvable 3-in-1 format and transparent per-dose pricing. As with any telehealth ED brand, the most useful reviews are specific ones - onset, how it felt, billing clarity and support - rather than star averages, and a brand's own testimonials are marketing, not independent evidence. Because experiences vary with your health and dose, read reviews as directional and confirm the current price and formulation with DirectMeds.",
    },
  ],
  rexmd: [
    {
      question: "What is Rex MD Ignite?",
      answer:
        "Ignite is Rex MD's exclusive ED gummy - a chewable compound that combines sildenafil and tadalafil in one dose, a format you can't get from the standard brands. As a compounded, prescription-only product, it isn't FDA-approved the way the standalone generics are, so a licensed clinician's review is the safeguard; confirm the current formulation and price with Rex MD.",
    },
    {
      question: "Does Rex MD work?",
      answer:
        "Rex MD prescribes proven ED medications - branded and generic Viagra and Cialis, daily tadalafil, and its Ignite gummy - all of which work through the established PDE5 pathway to improve blood flow. For appropriate candidates these are effective, though individual results vary and a licensed clinician decides what's suitable for you.",
    },
    {
      question: "How do I cancel Rex MD or avoid surprise refill charges?",
      answer:
        "Rex MD bills on a subscription, and the most common complaint in its public reviews is auto-refills being charged after a customer believed they had cancelled. Before ordering, confirm the refill schedule and cancellation policy on Rex MD's own site, set a reminder before your next billing date, and keep an eye on your statements. This is sensible with any telehealth subscription and especially worth doing here.",
    },
    {
      question: "Is Rex MD safe and legit?",
      answer:
        "Rex MD is a large, established men's-health telehealth brand that prescribes after a US-licensed provider review, so it is legitimate. Safety follows the usual ED-medication rules: it should never be combined with nitrates, and heart conditions and other medications matter, which the intake is there to catch. The main thing to manage is the subscription billing rather than the medical legitimacy.",
    },
    {
      question: "What do Rex MD reviews say?",
      answer:
        "Rex MD holds a strong rating - about 4.7 across more than 5,000 Trustpilot reviews - with many customers praising the support team by name. The recurring criticism is subscription billing: surprise auto-refill charges and cancellation friction. The experience clearly varies, so read specific, recent reviews, and confirm the plan terms before you subscribe.",
    },
  ],
  braverx: [
    {
      question: "What is BraveRX?",
      answer:
        "BraveRX is a men's-health telehealth brand that offers ED treatment online through the standard legitimate model: you complete an online consultation, a licensed clinician reviews your information, and, if appropriate, treatment is prescribed and shipped discreetly. It's less widely known than the biggest national brands, so confirm its current medication lineup and pricing on the BraveRX site.",
    },
    {
      question: "Does BraveRX work, and is it safe?",
      answer:
        "BraveRX prescribes ED medication after a licensed-clinician review, and the medications it provides work through proven pathways to improve blood flow. Safety follows the usual rules - never combine ED medication with nitrates, and certain heart conditions and drugs matter - which the provider review is designed to screen for. Individual results vary, and a clinician decides what's appropriate.",
    },
    {
      question: "What do BraveRX reviews say?",
      answer:
        "BraveRX is a smaller, less widely known brand than the biggest national names, and we have not independently verified its current medication lineup or pricing. So the most useful step is to read recent, specific customer reviews and confirm the plans, formats and costs directly on the BraveRX site before signing up.",
    },
  ],
  shed: [
    {
      question: "What is SHED, and how does the nasal spray work?",
      answer:
        "SHED is a no-pill ED treatment delivered as an intranasal spray (its Roxus product) rather than a tablet you swallow. The intranasal route is marketed for fast, on-demand onset and for men who prefer not to take a pill. It remains a prescription treatment delivered after a licensed-clinician review; confirm the specific medication and instructions with the provider.",
    },
    {
      question: "Does SHED work, and how fast?",
      answer:
        "SHED's nasal-spray format is designed and marketed for quicker onset than a swallowed pill, which is its main point of difference. Actual results and timing vary by person and by the specific medication prescribed, so treat marketing claims about speed as approximate and follow the guidance on your prescription.",
    },
    {
      question: "Is SHED safe and legit?",
      answer:
        "SHED is a legitimate option as long as a licensed clinician reviews your health before prescribing - that review is the safeguard, and a service that skips it is the real red flag. As with all ED treatment, it should not be combined with nitrate medications, and heart conditions and other drugs matter. Because it's a newer, niche no-pill option, confirm the current details and pricing on the provider's own site.",
    },
    {
      question: "What do SHED reviews say?",
      answer:
        "SHED is a newer, niche entry in the no-pill ED category, so there's less long-term public feedback than for the big pill brands. The most useful approach is to read recent, specific reviews about onset, the spray experience and support, rather than rely on averages, and to confirm the current product and price with the provider before ordering.",
    },
  ],
  hone: [
    {
      question: "Is Hone Health legit?",
      answer:
        "Yes - Hone Health is a legitimate, physician-staffed hormone and men's-health telehealth service that carries a 4.8 Trustpilot rating across more than 12,000 reviews. Unlike pill-first ED clinics, it starts with real bloodwork and a licensed-physician consult before treating. The honest caveat isn't legitimacy but its membership model: there's a recurring pattern of billing, cancellation and app-login complaints, so confirm the membership, lab and medication costs and the cancellation terms before you sign up.",
    },
    {
      question: "How much does Hone Health cost?",
      answer:
        "Hone prices as a membership plus medication, not a single per-dose figure. Approximate published costs: a blood test around $65 (40+ biomarkers), a membership (Basic around $25/mo, Premium around $149/mo), and medication billed separately - sildenafil around $40/mo, tadalafil from about $25/mo, testosterone from about $28/mo. That stacks higher than a pill-only clinic, which is the trade-off for the lab-based, physician-led model. Prices change, so confirm the current cost on Hone's own site before ordering.",
    },
    {
      question: "What do Hone Health reviews say?",
      answer:
        "Hone's 4.8 Trustpilot score (12,000+ reviews) is consistently strong, with repeated praise for doctors who explain lab results and a responsive support team. The recurring complaints cluster around billing and cancellation (membership and lab charges, difficulty cancelling), occasional delays between paying and receiving medication, and a finicky app login. Go in aware of the membership's moving parts and keep an eye on your statements.",
    },
    {
      question: "Does Hone Health treat erectile dysfunction?",
      answer:
        "Yes. Hone treats ED two ways: with the same standard PDE5 pills everyone else offers (sildenafil, tadalafil), and - when low testosterone is the underlying cause - with physician-guided testosterone therapy aimed at the root cause. Because it runs real bloodwork first, it's best suited to men who want the cause of their ED investigated, not just a quick pill. A prescription isn't guaranteed; it depends on your results and the physician's judgment.",
    },
  ],
  rodeo: [
    {
      question: "Is Rodeo Men's Health legit?",
      answer:
        "Yes - Rodeo Men's Health is a legitimate telehealth service that prescribes its compounded ED formula after an online medical questionnaire reviewed by a licensed provider. As with every compounded multi-ingredient product, the honest caveats are that the blend isn't FDA-approved the way standalone generic sildenafil or tadalafil are, the exact formula and format can vary, and it's a newer brand without a long public review record - so confirm the current formula, price and cancellation terms before ordering.",
    },
    {
      question: "How much does Rodeo Men's Health cost?",
      answer:
        "Rodeo prices per dose on a plan. Published pricing works out to roughly $13.20 per dose on a 5-dose monthly plan (about $66/mo) and around $9.90 per dose on a 10-dose plan (about $99/mo), with the final price confirmed after you complete the medical questionnaire. That's competitive within the compounded multi-ingredient class. Prices and plans change, so verify the current cost on Rodeo's own site.",
    },
    {
      question: "What is in Rodeo's ED formula?",
      answer:
        "Rodeo's hero product is a compounded sublingual 4-in-1 ED formula - a single under-the-tongue dose that typically combines two PDE5 inhibitors (sildenafil and tadalafil) with apomorphine and L-citrulline, aiming at more than one mechanism at once. Because it's compounded, the exact actives and format (vial or troche) can vary, so confirm the specific formulation at checkout. The apomorphine component can cause nausea in some men.",
    },
    {
      question: "Is Rodeo Men's Health worth it, and does it work?",
      answer:
        "Rodeo is a credible, differentiated option for men who want a multi-mechanism dose in a fast-absorbing sublingual format - especially if a single standard pill hasn't fully worked. The multi-ingredient blend and the under-the-tongue delivery are its real points of difference. If you simply want the cheapest proven single generic, a value clinic will undercut it. As with all PDE5 medication, it isn't appropriate for men who take nitrates or have certain heart conditions, which the intake is there to catch.",
    },
  ],
};


export async function reviewMetadata(slug: string, ctx: SiteContext): Promise<Metadata> {
  const config = await getConfig(ctx.vertical);
  const review = (config.reviews ?? []).find((r) => r.slug === slug);
  if (!review) return { title: "Review Not Found" };

  const provider = config.providers.find((p) => p.id === review.providerId);
  if (!provider) return { title: "Review Not Found" };

  // Overrides are written against weight-loss offers (GLP-1 pricing etc.), so
  // a shared provider id on another vertical (directmeds on HRT) falls back to
  // the generic template instead of inheriting weight-loss claims.
  const override = REVIEW_SEO_OVERRIDES[slug];
  // Single-vertical ED site: no provider is reviewed under two verticals, so no
  // vertical qualifier is needed. This keeps titles clean - "Hims Review 2026",
  // not "Hims ED Treatment Review 2026".
  const pageTitle =
    override?.title ?? `${provider.name} Review 2026: Cost, Results & Is It Worth It?`;
  const pageDescription = override?.description ?? review.shortSummary;

  // Operator policy (Aug 2026): provider reviews are indexable by default - the
  // goal is impressions across every vertical first. Exception (Sep 2026): thin
  // filler/unmonetized-brand reviews on weight-loss are noindex,follow so crawl
  // budget on the young hub concentrates on the money pages (see
  // NOINDEX_WL_REVIEW_SLUGS); "follow" keeps link equity flowing.
  const url = canonicalUrl(ctx, `/reviews/${slug}`);
  const isThinNoindex = ctx.vertical === "weight-loss" && NOINDEX_WL_REVIEW_SLUGS.has(slug);

  return {
    title: pageTitle,
    description: pageDescription,
    robots: ctx.noindex
      ? { index: false, follow: false }
      : isThinNoindex
        ? { index: false, follow: true }
        : undefined,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      url,
      type: "article",
    },
  };
}

export async function ReviewPageView({ slug, ctx }: { slug: string; ctx: SiteContext }) {
  const config = await getConfig(ctx.vertical);
  const review = (config.reviews ?? []).find((r) => r.slug === slug);
  if (!review) return notFound();

  const provider = config.providers.find((p) => p.id === review.providerId);
  if (!provider) return notFound();

  const legit = REVIEW_LEGIT[slug];

  // Site's own editorial rating for this provider (same scoring shown on the
  // homepage), keyed off its ranking position. Surfaced visibly on the page.
  // NOTE: intentionally NOT emitted as review/aggregateRating structured data -
  // re-publishing Trustpilot's aggregate and self-assigned editorial scores as
  // Product rating markup to earn SERP stars is a review-snippet policy risk
  // (and earned ~0 clicks per Search Appearance). The ratings remain visible as
  // page content; only the star-generating schema is removed.
  const rankIndex = config.ranking.providerOrder.indexOf(provider.id);
  const editorial =
    rankIndex >= 0
      ? config.ranking.positions[rankIndex] ??
        config.ranking.positions[config.ranking.positions.length - 1]
      : null;
  const editorialStars = editorial ? editorial.score / 2 : 0;
  const editorialFullStars = Math.floor(editorialStars);
  const editorialHasHalf = editorialStars % 1 >= 0.5;

  // Promo popup for this provider, if it has a registered creative.
  const promoPopup = resolvePromoPopup([provider]);

  // Note: we intentionally do NOT emit an AggregateOffer/price in the schema.
  // A structured price can surface in the SERP rich result and goes stale the
  // moment a provider changes pricing, so on-page pricing tables stay the single
  // source of truth and the search snippet carries no price.

  // Review/AggregateRating Product schema deliberately removed - see the note
  // on the editorial rating above. The visible on-page Trustpilot score and
  // editorial rating stay; we just don't request star rich snippets.

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": canonicalUrl(ctx, `/reviews/${slug}`),
    url: canonicalUrl(ctx, `/reviews/${slug}`),
    name: `${provider.name} Review`,
    dateModified: latestUpdate(review.updatedAt),
    isPartOf: { "@type": "WebSite", name: "ED Treatment Hub", url: ctx.origin },
    ...pageReviewSchema(`/reviews/${slug}`),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl(ctx, "/") },
      { "@type": "ListItem", position: 2, name: "Reviews", item: canonicalUrl(ctx, "/reviews") },
      { "@type": "ListItem", position: 3, name: `${provider.name} Review`, item: canonicalUrl(ctx, `/reviews/${slug}`) },
    ],
  };

  // FAQ - real, query-shaped questions answered entirely from this review's
  // own researched content (pricing, treatments, best-for, verdict). Powers
  // both the visible FAQ section and the FAQPage schema (rich results / PAA).
  const reviewFaqs = [
    { question: `Is ${provider.name} legit?`, answer: legit?.verdict ?? review.reviewIntro },
    { question: `How much does ${provider.name} cost?`, answer: review.pricingSummary },
    review.treatmentOptions?.length
      ? { question: `What treatments does ${provider.name} offer?`, answer: `${provider.name} offers ${review.treatmentOptions.join(", ")}.` }
      : null,
    review.bestFor?.length
      ? { question: `Who is ${provider.name} best for?`, answer: `${provider.name} is best for ${review.bestFor.join("; ")}.` }
      : null,
    { question: `Is ${provider.name} worth it?`, answer: review.finalVerdict },
    // Extra, query-shaped FAQs for this provider's branded sub-intents
    // (ingredients, dosage, cost, format, safety). Single-vertical ED build, so
    // no cross-vertical price/claim bleed to guard against.
    ...(REVIEW_EXTRA_FAQS[slug] ?? []),
  ].filter((f): f is { question: string; answer: string } => !!f && !!f.answer);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: reviewFaqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  const relatedBattles = (config.battles ?? []).filter(
    (b) => b.provider1Id === provider.id || b.provider2Id === provider.id
  );

  // This provider's own question cluster (is-X-legit / X-cost / X-alternatives)
  // - the highest-intent internal links a review can carry. Rendered only for
  // cluster articles that actually exist in the config.
  const clusterSlugs = [
    { slug: `is-${provider.id}-legit`, label: `Is ${provider.name} legit?` },
    { slug: `${provider.id}-cost`, label: `How much does ${provider.name} cost?` },
    { slug: `${provider.id}-alternatives`, label: `Best ${provider.name} alternatives` },
  ].filter((c) => (config.articles ?? []).some((a) => a.slug === c.slug));

  // Related articles: actually related, not just the first three in the array.
  // Prefer articles that mention this provider (excluding its own cluster,
  // which has a dedicated box below), then fill with the newest guides.
  const clusterSet = new Set(clusterSlugs.map((c) => c.slug));
  const mentions = (a: { slug: string; title: string }) =>
    a.slug.includes(provider.id) || a.title.toLowerCase().includes(provider.name.toLowerCase());
  const nonCluster = (config.articles ?? []).filter((a) => !clusterSet.has(a.slug));
  const relatedArticles = [
    ...nonCluster.filter(mentions),
    ...nonCluster
      .filter((a) => !mentions(a))
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")),
  ].slice(0, 3);

  return (
    <div className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Hero header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-[1000px] px-4 pb-8 pt-8 sm:px-6 sm:pt-10">
          <Breadcrumbs
            items={[
              { label: "Home", href: hubLink(ctx, "/") },
              { label: "Reviews", href: hubLink(ctx, "/reviews") },
              { label: `${provider.name} Review` },
            ]}
          />

          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <div className="flex h-[50px] w-[130px] shrink-0 items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={provider.logo} alt={`${provider.name} logo`} className="max-h-full max-w-full object-contain" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#191919] sm:text-[28px]">
                  {provider.name} Review 2026
                </h1>
                <p className="mt-0.5 text-[14px] text-gray-700">
                  {provider.tagline}
                </p>
                <LastUpdated date={latestUpdate(review.updatedAt)} className="mt-1" />
                {editorial && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-4 w-4",
                            i < editorialFullStars
                              ? "fill-[#FDB515] text-[#FDB515]"
                              : i === editorialFullStars && editorialHasHalf
                                ? "fill-[#FDB515]/50 text-[#FDB515]"
                                : "fill-gray-300 text-gray-300"
                          )}
                          strokeWidth={0}
                        />
                      ))}
                    </div>
                    <span className="text-[14px] font-bold text-[#191919]">
                      {editorial.score}/10
                    </span>
                    <span className="text-[13px] text-gray-500">
                      {editorial.label} - our rating
                    </span>
                  </div>
                )}
                {/* Desktop: byline inside the title column. Mobile renders it
                    full-width below the header row instead (see sm:hidden). */}
                <div className="hidden sm:block">
                  <MedicalReviewBar path={`/reviews/${slug}`} className="mt-3 max-w-[760px]" compact />
                </div>
              </div>
            </div>
            <div className="sm:hidden">
              <MedicalReviewBar path={`/reviews/${slug}`} schema={false} />
            </div>
            <ProviderCta
              href={provider.affiliateUrl}
              providerName={provider.name}
              providerSlug={provider.id}
              pageType="review"
              sourceFlow="provider_review"
              className="flex h-[44px] items-center justify-center gap-2 rounded-lg bg-[#4B5563] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[#374151] sm:shrink-0"
            >
              Visit {provider.name}
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </ProviderCta>
          </div>
          <TrustDisclosure disclaimerHref={hubLink(ctx, "/disclaimer")} />
        </div>
      </div>

      <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6">
        {/* Quick summary strip */}
        <div className="mb-8 flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-white px-5 py-4 sm:gap-6">
          {review.trustBadges && review.trustBadges.length > 0 ? (
            review.trustBadges.map((badge) => (
              <div key={badge} className="flex items-center gap-2 text-[13px] text-gray-600">
                <Check className="h-4 w-4 text-emerald-500" strokeWidth={2} />
                {badge}
              </div>
            ))
          ) : (
            <>
              <div className="flex items-center gap-2 text-[13px] text-gray-600">
                <Shield className="h-4 w-4 text-[#111111]" strokeWidth={1.5} />
                Licensed Providers
              </div>
              <div className="flex items-center gap-2 text-[13px] text-gray-600">
                <Clock className="h-4 w-4 text-[#111111]" strokeWidth={1.5} />
                Fast Home Delivery
              </div>
              <div className="flex items-center gap-2 text-[13px] text-gray-600">
                <Users className="h-4 w-4 text-[#111111]" strokeWidth={1.5} />
                Ongoing Support
              </div>
            </>
          )}
        </div>

        {/* The Bottom Line - the verdict up top, so the answer to "is it worth
            it" doesn't hide at the bottom of the page. */}
        {review.finalVerdict && (
          <div className="mb-8 rounded-2xl border border-[#111111]/20 bg-white p-5 shadow-sm sm:p-6">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.07em] text-[#111111]">The bottom line</p>
            <ReadableProse text={review.finalVerdict} paragraphClassName="text-[15px] leading-[1.8] text-gray-800" />
          </div>
        )}

        {/* This provider's products, shopping-style. Renders only when the
            provider has a catalog entry (otherwise no empty section). */}
        {PRODUCT_CATALOG.some((p) => p.providerId === provider.id) && (
          <div className="mb-8">
            <ProductCarousel
              providers={config.providers}
              title={`${provider.name} products & prices`}
              subtitle="Published prices with their conditions - the whole card links to the provider."
              onlyProviderIds={[provider.id]}
              pageType="review"
              pageUrl={canonicalUrl(ctx, `/reviews/${slug}`)}
            />
          </div>
        )}

        {/* Intro */}
        <div className="mb-8">
          <ReadableProse text={review.reviewIntro} paragraphClassName="text-[16px] leading-[1.8] text-gray-600" />
          {config.experts && config.experts.length > 0 && (
            <div className="mt-5">
              <ExpertByline
                expert={config.experts[0]}
                label="Reviewed by"
              />
            </div>
          )}
        </div>

        {/* Is [brand] legit? - trust block for the "is X legit" query cluster */}
        {legit && (
          <div className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 bg-emerald-50/50 px-6 py-4">
              <Shield className="h-5 w-5 text-emerald-600" strokeWidth={2} />
              <h2 className="text-[18px] font-bold text-[#191919]">
                Is {provider.name} legit?
              </h2>
            </div>
            <div className="p-6">
              <p className="mb-4 text-[15px] leading-[1.75] text-gray-600">
                {legit.verdict}
              </p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {legit.signals.map((signal) => (
                  <li key={signal} className="flex items-start gap-2.5 text-[14px] text-gray-800">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" strokeWidth={2} />
                    {signal}
                  </li>
                ))}
                {provider.trustpilotRating && provider.trustpilotReviewCount && (
                  <li className="flex items-start gap-2.5 text-[14px] text-gray-800">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" strokeWidth={2} />
                    Rated {provider.trustpilotRating}/5 across {provider.trustpilotReviewCount} Trustpilot reviews
                  </li>
                )}
              </ul>
              <p className="mt-4 text-[12px] leading-relaxed text-gray-400">
                &ldquo;Legitimate&rdquo; here means a real, licensed telehealth operation - not a
                guarantee of results. Compounded medications are not FDA-approved brand drugs. Always
                confirm current details and eligibility with the provider.
              </p>
            </div>
          </div>
        )}

        {/* Key Features + Pricing side by side on desktop */}
        <div className="mb-6 grid gap-6 sm:grid-cols-2">
          <Section title="Key Features">
            <ul className="space-y-2.5">
              {review.keyFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-[14px] text-gray-800">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" strokeWidth={2} />
                  {feature}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Treatment Options">
            <ul className="space-y-2.5">
              {review.treatmentOptions.map((option) => (
                <li key={option} className="flex items-start gap-2.5 text-[14px] text-gray-800">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111111]" />
                  {option}
                </li>
              ))}
            </ul>
          </Section>
        </div>

        {/* Pricing */}
        <Section title="Pricing">
          {review.pricingPlans && review.pricingPlans.length > 0 && (
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              {review.pricingPlans.map((plan) => (
                <div key={plan.name} className="rounded-xl border border-gray-200 bg-gray-50/60 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[15px] font-bold text-[#191919]">{plan.name}</h4>
                    {plan.cadence && (
                      <span className="rounded-full bg-[#111111]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#111111]">
                        {plan.cadence}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] text-gray-500">{plan.medication}</p>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-[28px] font-extrabold leading-none text-[#191919]">{plan.price}</span>
                    {plan.unit && <span className="text-[14px] font-semibold text-gray-500">{plan.unit}</span>}
                    {plan.regularPrice && (
                      <span className="text-[15px] font-medium text-gray-400 line-through">{plan.regularPrice}</span>
                    )}
                  </div>
                  {plan.regularPrice && (
                    <span className="mt-2 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      Sale price
                    </span>
                  )}
                  {plan.highlights && plan.highlights.length > 0 && (
                    <ul className="mt-3 space-y-1.5">
                      {plan.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2 text-[13px] text-gray-600">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" strokeWidth={2} />
                          {h}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
          <ReadableProse text={review.pricingSummary} paragraphClassName="text-[15px] leading-[1.75] text-gray-600" />
        </Section>

        {/* The ED Treatment audit - verified-facts card. Registry-gated:
            providers whose data isn't fully verified render nothing. */}
        <ProviderAudit providerId={provider.id} providerName={provider.name} vertical={ctx.vertical} />

        {/* How it works */}
        {review.howItWorks && review.howItWorks.length > 0 && (
          <Section title={`How ${provider.name} Works`}>
            <ol className="space-y-4">
              {review.howItWorks.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[13px] font-bold text-white">
                    {i + 1}
                  </div>
                  <div>
                    {step.timing && (
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#111111]">
                        {step.timing}
                      </span>
                    )}
                    <p className="text-[15px] font-bold text-[#191919]">{step.title}</p>
                    {step.detail && (
                      <p className="mt-0.5 text-[14px] leading-[1.65] text-gray-600">{step.detail}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {/* Pros & Cons */}
        <div className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="grid sm:grid-cols-2">
            <div className="p-6 sm:border-r sm:border-gray-100">
              <h3 className="mb-4 flex items-center gap-2 text-[15px] font-bold text-emerald-700">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100">
                  <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2.5} />
                </div>
                Pros
              </h3>
              <ul className="space-y-2.5">
                {review.pros.map((pro) => (
                  <li key={pro} className="flex items-start gap-2.5 text-[14px] text-gray-800">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" strokeWidth={2} />
                    {pro}
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-gray-100 p-6 sm:border-t-0">
              <h3 className="mb-4 flex items-center gap-2 text-[15px] font-bold text-red-600">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100">
                  <X className="h-3.5 w-3.5 text-red-500" strokeWidth={2.5} />
                </div>
                Cons
              </h3>
              <ul className="space-y-2.5">
                {review.cons.map((con) => (
                  <li key={con} className="flex items-start gap-2.5 text-[14px] text-gray-800">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400" strokeWidth={2} />
                    {con}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Mid-page CTA */}
        <div className="mb-6 rounded-xl border border-[#111111]/10 bg-[#111111]/[0.03] p-5 text-center sm:p-6">
          <p className="mb-3 text-[16px] font-bold text-[#191919]">
            Interested in {provider.name}?
          </p>
          <p className="mb-4 text-[13px] text-gray-500">
            Visit their site to check eligibility and current pricing.
          </p>
          <ProviderCta
            href={provider.affiliateUrl}
            providerName={provider.name}
            providerSlug={provider.id}
            pageType="review"
            sourceFlow="provider_review"
            className="inline-flex h-[44px] items-center justify-center gap-2 rounded-lg bg-[#4B5563] px-8 text-[14px] font-bold text-white transition-colors hover:bg-[#374151]"
          >
            Visit {provider.name}
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </ProviderCta>
        </div>

        {/* Best For */}
        <Section title="Who It's Best For">
          <ul className="space-y-2.5">
            {review.bestFor.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[14px] text-gray-800">
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" strokeWidth={2} />
                {item}
              </li>
            ))}
          </ul>
        </Section>

        {/* In-depth editorial deep-dive (long-form, rendered when present) */}
        {review.sections && review.sections.length > 0 && (
          <article className="mb-8 space-y-8 border-t border-gray-200 pt-8">
            {review.sections.map((section, i) => (
              <section key={i}>
                <h2 className="mb-3 text-[20px] font-bold text-[#191919]">{section.heading}</h2>
                <div
                  className="article-body text-[16px] leading-[1.75] text-gray-800"
                  dangerouslySetInnerHTML={{ __html: enhanceArticleHtml(section.body) }}
                />
              </section>
            ))}
          </article>
        )}

        {/* Trustpilot Reviews */}
        {(provider.trustpilotReviews?.length ?? 0) > 0 && (
          <div className="mb-6">
            <TrustpilotCarousel
              providerName={provider.name}
              providerLogo={provider.logo}
              reviews={provider.trustpilotReviews!}
              rating={provider.trustpilotRating}
              reviewCount={provider.trustpilotReviewCount}
            />
          </div>
        )}

        {/* Community feedback - real Reddit threads, rendered Reddit-style.
            Each registry entry names the vertical its threads were captured
            for (legacy entries without one are weight-loss research), so the
            block renders only on the matching vertical. */}
        {REVIEW_COMMUNITY_FEEDBACK[slug] &&
          (REVIEW_COMMUNITY_FEEDBACK[slug].vertical ?? "weight-loss") === ctx.vertical && (
          <div className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 sm:p-7">
            <div className="mb-2 flex items-center gap-2.5">
              <RedditMark className="h-7 w-7 shrink-0" />
              <h2 className="text-[20px] font-bold text-[#191919]">
                What Reddit says about {provider.name}
              </h2>
            </div>
            <p className="mb-5 text-[14.5px] leading-relaxed text-gray-700">
              {REVIEW_COMMUNITY_FEEDBACK[slug].intro}
            </p>

            <div className="space-y-4">
              {REVIEW_COMMUNITY_FEEDBACK[slug].threads.map((t, i) => (
                <div key={i} className="rounded-xl border border-gray-200 bg-[#FCFCFC] p-4 sm:p-5">
                  {/* Post header - the Reddit identity line */}
                  <div className="mb-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF4500] text-[10px] font-bold text-white">
                      r/
                    </span>
                    {t.subreddit ? (
                      <>
                        <span className="font-bold text-[#191919]">{t.subreddit}</span>
                        <span className="text-gray-400">·</span>
                        <span className="text-gray-500">u/{t.author}</span>
                      </>
                    ) : (
                      <span className="font-bold text-[#191919]">u/{t.author}</span>
                    )}
                    {t.age && (
                      <>
                        <span className="text-gray-400">·</span>
                        <span className="text-gray-400">{t.age}</span>
                      </>
                    )}
                  </div>

                  {t.title && (
                    <p className="mb-2 text-[15.5px] font-bold leading-snug text-[#191919]">{t.title}</p>
                  )}

                  <div className="space-y-2">
                    {t.body.map((para, j) => (
                      <p key={j} className="text-[13.5px] leading-[1.7] text-gray-600">
                        {para}
                      </p>
                    ))}
                  </div>

                  {/* Vote / comment pills - only real counts, never estimates */}
                  {(t.upvotes !== undefined || t.commentCount !== undefined) && (
                    <div className="mt-3 flex items-center gap-2">
                      {t.upvotes !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[12px] font-bold text-gray-600">
                          <ArrowBigUp className="h-4 w-4 text-[#FF4500]" strokeWidth={2} />
                          {t.upvotes}
                          <ArrowBigDown className="h-4 w-4 text-gray-400" strokeWidth={2} />
                        </span>
                      )}
                      {t.commentCount !== undefined && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-[12px] font-semibold text-gray-600">
                          <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
                          {t.commentCount} comments
                        </span>
                      )}
                    </div>
                  )}

                  {/* Replies - threaded with the Reddit comment line */}
                  {t.replies && t.replies.length > 0 && (
                    <div className="mt-3 space-y-3 border-l-2 border-gray-200 pl-4">
                      {t.replies.map((r, j) => (
                        <div key={j}>
                          <div className="mb-1 flex items-center gap-1.5 text-[12px]">
                            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-gray-300 text-[9px] font-bold uppercase text-white">
                              {r.author.charAt(0)}
                            </span>
                            <span className="font-bold text-gray-800">u/{r.author}</span>
                          </div>
                          <p className="text-[13px] leading-[1.65] text-gray-600">{r.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <p className="mt-5 border-t border-gray-100 pt-4 text-[14px] leading-relaxed text-gray-700">
              <span className="font-semibold text-[#191919]">The takeaway: </span>
              {REVIEW_COMMUNITY_FEEDBACK[slug].takeaway}
            </p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-gray-400">
              Excerpts from public Reddit posts, lightly trimmed; vote and comment counts shown as
              captured at the time of review. Reddit is a trademark of Reddit, Inc. and is not
              affiliated with this site.
            </p>
          </div>
        )}

        {/* Independent YouTube review - registry-gated, one real video per
            provider, embedded click-to-load so the iframe never weighs on
            initial load. */}
        <YoutubeReviewSection providerId={provider.id} providerName={provider.name} vertical={ctx.vertical} />

        {/* Final Verdict */}
        <div className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4">
            <h3 className="text-[18px] font-bold text-[#191919]">Final Verdict</h3>
          </div>
          <div className="p-6">
            <ReadableProse text={review.finalVerdict} paragraphClassName="text-[15px] leading-[1.75] text-gray-600" />
            <ProviderCta
              href={provider.affiliateUrl}
              providerName={provider.name}
              providerSlug={provider.id}
              pageType="review"
              sourceFlow="provider_review"
              className="mt-5 flex h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#4B5563] text-[15px] font-bold text-white transition-colors hover:bg-[#374151] sm:w-auto sm:px-8"
            >
              Visit {provider.name}
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </ProviderCta>
          </div>
        </div>

        {/* FAQ */}
        {reviewFaqs.length > 0 && (
          <div className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4">
              <h2 className="text-[18px] font-bold text-[#191919]">
                {provider.name} Review: FAQs
              </h2>
            </div>
            <div className="divide-y divide-gray-100">
              {reviewFaqs.map((f, i) => (
                <div key={i} className="p-6">
                  <h3 className="mb-2 text-[15px] font-bold text-[#191919]">{f.question}</h3>
                  <p className="text-[14px] leading-[1.7] text-gray-600">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Not sure? Quiz CTA */}
        <div className="mb-8 rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm">
          <p className="mb-1 text-[15px] font-bold text-[#191919]">Not sure if {provider.name} is right for you?</p>
          <p className="mb-4 text-[13px] text-gray-500">Take our free quiz and get a personalized provider recommendation.</p>
          <Link
            href={hubLink(ctx, "/find-your-match")}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg border border-[#111111] px-6 text-[14px] font-bold text-[#111111] transition-colors hover:bg-[#111111]/5"
          >
            Find Your Match
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
          </Link>
        </div>

        {/* Related content */}
        {(relatedBattles.length > 0 || relatedArticles.length > 0) && (
          <div className="mb-6">
            <h3 className="mb-4 text-[18px] font-bold text-[#191919]">Related</h3>
            <div className="space-y-2">
              {relatedBattles.map((battle) => {
                const otherProvider = config.providers.find(
                  (p) => p.id === (battle.provider1Id === provider.id ? battle.provider2Id : battle.provider1Id)
                );
                return (
                  <Link
                    key={battle.slug}
                    href={hubLink(ctx, `/${battle.slug}`)}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-[14px] font-medium text-[#191919] transition-colors hover:border-[#111111]/30 hover:bg-[#111111]/[0.02]"
                  >
                    <span className="text-[#111111]">{provider.name} vs {otherProvider?.name}</span>
                    <span className="ml-auto text-[12px] text-gray-400">Compare</span>
                  </Link>
                );
              })}
              {relatedArticles.map((article) => (
                <Link
                  key={article.slug}
                  href={hubLink(ctx, `/articles/${article.slug}`)}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-[14px] font-medium text-[#191919] transition-colors hover:border-[#111111]/30 hover:bg-[#111111]/[0.02]"
                >
                  <span className="truncate">{article.title}</span>
                  <span className="ml-auto shrink-0 text-[12px] text-gray-400">{article.readTime}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Provider question cluster - the review's highest-intent internal links */}
        {clusterSlugs.length > 0 && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 sm:p-7">
            <h2 className="mb-1 text-[17px] font-bold text-[#191919]">
              More on {provider.name}
            </h2>
            <p className="mb-4 text-[13.5px] text-gray-500">
              The questions people ask before signing up - answered in depth.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {clusterSlugs.map((c) => (
                <Link
                  key={c.slug}
                  href={hubLink(ctx, `/articles/${c.slug}`)}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-[14px] font-semibold text-[#111111] transition-colors hover:border-[#111111]/30 hover:bg-[#111111]/[0.02]"
                >
                  <span className="truncate">{c.label}</span>
                  <ArrowRight className="ml-auto h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                </Link>
              ))}
            </div>
          </div>
        )}

        <SourcesMethodology
          ctx={ctx}
          providers={[{ id: provider.id, name: provider.name }]}
          headingLabel={provider.name}
          kind="review"
        />
      </div>

      {/* Mobile-only promo popup - shown on the provider's own review page when
          it has a registered creative (same once-per-session behavior as on
          comparisons). */}
      {promoPopup && (
        <PromoPopup
          spec={promoPopup}
          href={provider.affiliateUrl}
          position={rankIndex >= 0 ? rankIndex + 1 : undefined}
        />
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-[17px] font-bold text-[#191919]">{title}</h3>
      {children}
    </div>
  );
}
