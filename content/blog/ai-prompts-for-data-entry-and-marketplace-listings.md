---
title: "AI Prompts for Web Research, Apollo Data Entry and Marketplace Listings"
slug: "ai-prompts-for-data-entry-and-marketplace-listings"
date: "2026-12-29"
date_modified: "2026-12-29"
category: "Data Entry"
featured_image: "/images/blog-data-entry.svg"
description: "A simple workflow for web research, Apollo lead sheets, clean data entry and Facebook Marketplace product listings, with copy-ready AI prompts and checks."
draft: false
seo_title: "AI Prompts for Data Entry and Apollo Lead Research"
seo_description: "Use AI for web research, Apollo lead sheets, data cleaning and Facebook Marketplace listings, with prompts and accuracy checks for each step."
image_alt: "Spreadsheet rows being researched, checked and turned into a product listing"
---
I do data entry work, including web research and Apollo, and I also work with products on Facebook Marketplace. This guide sets out a simple way to use AI for those tasks. AI can help with structure and wording, but the facts must come from a source you can check.

## Agree the columns before you start

Ask the client what a finished row looks like. Write down the column names, the format of each one and what to do when a value cannot be found. A typical lead sheet has company, website, contact name, job title, country, source link and date checked.

```
Act as a data entry planner. TASK: [What the client asked for]. Suggest the spreadsheet columns, the format for each column, which fields are required and a rule for missing values. List the questions I should ask the client before starting. Do not add any data.
```

## Research on the web

Start with the company's own website, then confirm details against a second source. Save the link where you found each value. If two sources disagree, note it instead of guessing.

Do not ask a chatbot to supply email addresses or phone numbers. It can produce values that look correct and are not.

```
Here are my notes copied from [source links]: [Notes]. Put them into these columns: [Columns]. Use only what is in the notes. Write "Not found" where a value is missing, and list anything that looks outdated or contradictory.
```

## Work with Apollo lists

Apollo is a tool for finding business contacts. Before searching, fix the client's target: industry, country, company size and job titles. Review a small sample before building a long list, so that a wrong filter does not waste hours.

- Check that the person still holds the role.
- Check that the company matches the target industry and size.
- Treat an unverified email as unverified, and label it in the sheet.
- Remove duplicates before delivery.

```
Act as a lead research assistant. CLIENT TARGET: [Industry, country, company size, job titles]. Suggest job title variations and exclusions for my search, then give me a short checklist to decide whether a result fits. Do not invent companies or people.
```

Contact details are personal data. Follow Apollo's terms, the client's instructions and the privacy and email rules that apply to the people on the list. Remove names, emails and numbers before pasting rows into a public AI tool.

## Clean the sheet

Common problems are duplicate rows, mixed date formats, extra spaces and names in the wrong column. Keep the original file and clean a copy. Sample rows with fake values are enough to get a formula.

```
I use [Excel or Google Sheets]. My columns are [Columns]. Problem: [What is wrong]. Example rows with fake values: [Rows]. Give me formulas or steps to fix it, explain where to put them and how to check that no row was lost.
```

For single text fields, the free [extra space remover and text case converter](/#ai-tools) can help.

## Write a Marketplace listing

Look at the product or the supplier's details first. Note the name, condition, size, colour, what is included, any fault, the price, the city and how delivery works.

```
Write a Facebook Marketplace listing. PRODUCT: [Name]. CONDITION: [New or used, with faults]. DETAILS: [Size, colour, what is included]. PRICE: [Price]. LOCATION: [City]. DELIVERY: [Options]. Give me a clear title and a short description in simple English. Do not add features, warranty, discounts or stock claims that I did not give.
```

Use your own photos or photos you are allowed to use, and check Facebook's current commerce policies before listing. When buyers ask questions, answer from what you know about the item.

## Common mistakes in research sheets

The examples below are made up.

- **Long sentences in a Yes or No column.** Write "Yes", "No" or "Not found", and put any explanation in a notes column.
- **"Not applicable" used for missing data.** Use "Not applicable" only when the question does not apply. If you searched and found nothing, write "Not found".
- **Cut-off text.** "here is no record" should read "There is no record". Read the first letters of pasted cells.
- **Stray symbols and blank cells.** A cell with only "/" tells the client nothing. Fill it or mark it "Not found".
- **Extra spaces.** In a spare column, `=TRIM(C2)` removes leading, trailing and repeated spaces.
- **Website that does not match the company.** If "Example Lending" links to an unrelated domain, open the page and confirm it before keeping the link.

```
Review these spreadsheet rows. Company names and links have been replaced with fake ones. Columns: [Columns]. Rows: [Rows]. List cut-off text, stray symbols, blank cells, inconsistent answers and long text that should be a short value. Show a suggested fix for each and do not add new facts.
```

## Check before you deliver

1. Open a sample of source links and compare them with the sheet.
2. Sort each column to spot blanks and odd values.
3. Count rows against what the client asked for.
4. Say clearly which values are missing or unverified.
5. Send the file only to the people who should have it.

For more on checking AI output, read [how to fact-check AI answers](/blog/how-to-fact-check-ai-answers-before-publishing.html) and [using AI with private documents](/blog/how-to-use-ai-with-private-documents-safely.html).
