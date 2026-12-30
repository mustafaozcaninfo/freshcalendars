---
title: "Python 3.11 End-of-Life Is October 2027, Security Fixes Only"
description: "Python 3.11 end of life is scheduled for October 2027, per the Python Developer's Guide. Compare 3.12 and 3.13 dates and the source-only fix rule."
type: explainer
publishedAt: "2027-02-01T15:10:00-05:00"
authors: [jessica-hartwell]
category: gaming-tech
keywords: ["python 3.11 end of life date", "python 3.11 end of life", "python 3.11 security support", "python 3.12 end of life date"]
assets:
  overlay: false
  noKit: "A scheduled support end month for a language version; no release or watch sheet fits it"
  kicker: "Python support dates, 2027"
  date: "2027-10-01"
  card: { top: "Python 3.11 end of life", big: "October 2027", bottom: "Scheduled; can be adjusted" }
  art:
    kind: timeline
    title: "Python 3.11 Ends October 2027"
    dek: "Security fixes for 3.11 are source only until then."
    items:
      - ["Oct. 24, 2022", "3.11.0 final"]
      - ["April 2, 2024", "3.11.9 release"]
      - ["October 2027", "End of life"]
hero:
  src: ../../../../assets/news/python-3-11-end-of-security-support-october-2027/python-3-11-end-of-security-support-october-2027.jpg
  alt: "Python 3.11 Ends October 2027: a timeline card with Oct. 24, 2022 3.11.0 final, April 2, 2024 3.11.9 release, October 2027 End of life"
  title: "Python support dates, 2027"
  caption: "Security fixes for 3.11 are source only until then."
summary:
  - "The Python Developer's Guide schedules the end of life of Python 3.11 for October 2027 and names no day."
  - "Security fix releases for 3.11 are source only and come as needed until October 2027."
  - "Python 3.12 is scheduled to reach end of life in October 2028, and Python 3.13 in October 2029."
faq:
  - q: "When was Python 3.11.0 released?"
    a: "The final 3.11.0 release came out on Monday, Oct. 24, 2022."
  - q: "What was the last 3.11 bugfix release with installers?"
    a: "It was 3.11.9, on Tuesday, April 2, 2024. The release schedule calls it the final regular bugfix release with binary installers."
  - q: "Can the October 2027 date change?"
    a: "Yes. The Developer's Guide prints it in italics, and its note says italic dates are scheduled and can be adjusted."
sources:
  - title: "PEP 664 – Python 3.11 Release Schedule"
    url: "https://peps.python.org/pep-0664/"
    publisher: "Python Software Foundation"
  - title: "Supported versions, Python Developer's Guide"
    url: "https://devguide.python.org/versions/"
    publisher: "Python Software Foundation"
internalLinks:
  - href: "/printable-yearly-calendar.html"
    label: "Printable yearly calendar"
  - href: "/printable-weekly-calendar.html"
    label: "Printable weekly calendar"
related: [the-duskbloods-switch-2-march-18-2027-release-date-price, node-js-22-end-of-life-april-30-2027, ubuntu-22-04-standard-support-ends-may-2027]
draft: false
---

**Python 3.11 is scheduled to reach end of life in October 2027, according to the [Supported versions table in the Python Developer's Guide](https://devguide.python.org/versions/).** No day is given. The table lists the month as 2027-10 and marks 3.11 with the status "security." Its note adds that dates in italics are scheduled and can be adjusted. The 3.11 date is one of those.

## What security fixes does Python 3.11 get until October 2027?

Source only. The [3.11 release schedule](https://peps.python.org/pep-0664/), Python Enhancement Proposal (PEP) 664, files these under "Source-only security fix releases." They are provided irregularly, on an "as-needed" basis, until October 2027.

The same document puts the lifespan in years. Source-only security updates will be released until five years after the release of 3.11.0 final. That release arrived on Monday, Oct. 24, 2022.

Installers are a separate matter. The schedule names 3.11.9, released on Tuesday, April 2, 2024, as the final regular bugfix release with binary installers.

## Python 3.11 release and end-of-life timeline

| 3.11 milestone | Date | Weekday |
|---|---|---|
| 3.11.0 final | Oct. 24, 2022 | Monday |
| 3.11.9, final regular bugfix release with binary installers | April 2, 2024 | Tuesday |
| End of life (scheduled) | October 2027 | No day given |

By our computation, 3.11.9 came 526 days after 3.11.0. From April 2024 to October 2027 is three and a half years, counted in months. The whole span, from the first final release to the scheduled end, is five years.

## How does the Python 3.11 end date compare with 3.12 and 3.13?

The two later versions follow at one-year steps. All three carry the "security" status in the Developer's Guide, and all three end dates are scheduled ones.

| Version | First release | Scheduled end of life | Years of life |
|---|---|---|---|
| 3.11 | Monday, Oct. 24, 2022 | October 2027 | 5 |
| 3.12 | Monday, Oct. 2, 2023 | October 2028 | 5 |
| 3.13 | Monday, Oct. 7, 2024 | October 2029 | 5 |

The weekdays and year counts are our computation from the listed dates, using calendar months for the end points. Version 3.12 is scheduled to end one year after 3.11. Version 3.13 ends two years after it on the same schedule.

## Planning around the October 2027 cutoff

Neither the table nor the release schedule names a day in October. The month can be marked on a [printable yearly calendar](/printable-yearly-calendar.html). Upgrade tasks fit on a [printable weekly calendar](/printable-weekly-calendar.html).

Other software has its own cutoffs. See the dates for [Node.js 22 end of life](/news/node-js-22-end-of-life-april-30-2027/), [Ubuntu 22.04 standard support](/news/ubuntu-22-04-standard-support-ends-may-2027/) and [Windows 11 25H2 Home and Pro](/news/windows-11-25h2-home-pro-end-of-support-october-13-2027/).
