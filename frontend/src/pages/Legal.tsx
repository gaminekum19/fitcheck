import type { ReactNode } from 'react'

function Doc({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-10 md:px-10 md:pt-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display mt-4 text-5xl md:text-6xl">{title}</h1>
      <div className="mt-10 space-y-5 leading-relaxed text-ivory/85 [&_h2]:mt-10 [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:uppercase [&_h2]:tracking-[0.16em] [&_h2]:text-ivory">
        {children}
      </div>
    </article>
  )
}

export const Privacy = () => (
  <Doc eyebrow="Trust" title="Photo privacy">
    <p className="border-l-2 border-ember pl-4 text-sm text-ivory-muted">
      Current policy: photos are analysed in memory and discarded straight away. Nothing is written to disk or to the database.
    </p>
    <h2>Why we ask for a photo</h2>
    <p>
      A full-body photo lets FitCheck estimate approximate body proportions. A clear, naturally lit photo lets it estimate
      a broad skin undertone. These are fashion estimates, not measurements, and they say nothing about identity or
      attractiveness.
    </p>
    <h2>What happens to it</h2>
    <p>
      Photos are processed in memory on the FitCheck server and discarded as soon as the analysis finishes. We keep only the estimates you choose to
      save, and you can delete them at any time. Photos are not sent to Gemini or any other third-party AI model.
    </p>
    <h2>Accuracy</h2>
    <p>
      Lighting, filters, camera white balance, makeup, pose and cropping all affect results. You can always correct
      the estimate.
    </p>
  </Doc>
)

export const AffiliateDisclosure = () => (
  <Doc eyebrow="Trust" title="Affiliate disclosure">
    <p>
      FitCheck may earn a commission if you purchase through certain links. This does not affect the price you pay.
    </p>
    <p>
      Products with an approved affiliate link are labelled <strong>Affiliate link</strong>. Other products use the
      normal retailer product page and are labelled <strong>Direct link</strong>; FitCheck earns nothing from those.
    </p>
    <p>
      Prices show their source and when they were last checked. Prices may change on the retailer site and may exclude
      delivery charges or coupons.
    </p>
  </Doc>
)
