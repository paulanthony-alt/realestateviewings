# Operations

## Running an order (studio console)

1. **Submitted.**
   - Open the order from `/admin`.
   - Check the photographs (download them individually from the photo grid), the brief and the acknowledgements.
2. **Under review → In production**, or **Awaiting materials** with a message explaining exactly what is needed. The message is required, and the customer sees it on their order and can upload more photographs.
3. **Production plan.**
   - Use "One scene per photo", then reorder.
   - Set the movement and duration for each scene.
   - Record the music track, its source and the licence reference. The QA checklist requires the licence.
4. **Generation attempts.**
   - Run generation in the provider's own tools; no API is called from this app.
   - Log every attempt here: scene, photo, motion, result, cost and failure notes.
   - Instructions that would add, remove, replace or enlarge features are rejected.
   - There are at most 20 attempts per source photo.
5. **Edit** outside the app, then upload the preview under "Previews and final files".
   - Tick **Contains AI-generated motion** when it applies. The customer sees this disclosure.
6. **Quality review.** Complete all nine checks against the source photographs (see `PRODUCTION_STANDARDS.md`), then **Approve QA**.
   - An approval only covers files uploaded before it. A new version needs a new approval.
7. **Publish** the preview, then set **Preview available**. The server checks that both have happened.
8. **Revision requested.**
   - Reply to each request.
   - Untick "counts against included rounds" for accuracy corrections or studio errors, which are always free.
   - Move back to **In production** and repeat steps 5 to 7.
9. **Approved by the customer.**
   - Upload the finals in each format.
   - Re-approve QA and publish each final.
   - Set **Delivered**.

Every status change, publish action and QA approval is written to `order_events` and `audit_log`.

## Notifications

`notifications` rows are created for submission, awaiting materials, preview available and delivered. No email is sent: rows are marked `skipped` until an email provider is configured (see `INTEGRATIONS.md`). Until then, tell customers directly when action is needed.

## Data retention and deletion

These are the working policy stated on the privacy page. **None of it is automated yet**; schedule a job before launch.

| Data | Retention | How to delete |
| --- | --- | --- |
| Uploads on unsubmitted drafts | 30 days after last update | Delete `order_assets` rows and their objects in `order-uploads` |
| Source photographs of delivered orders | 180 days after `delivered_at` | Remove objects in `order-uploads/{user}/{order}/`, then delete the asset rows |
| Previews | Delete when the order is delivered or cancelled | Remove preview objects and rows |
| Final films | Until the customer asks, or closes their account | `deliverables` bucket |
| Order, payment and audit records | As required for accounting | Keep. Anonymise the profile on account deletion. |
| Contact inquiries | 12 months | Delete `contact_inquiries` rows |

**Account deletion requests**:

1. Delete the storage objects under the user's prefix in both buckets.
2. Delete their orders' assets and deliverables rows.
3. Replace the personal fields on `profiles` and `property_details` (address and title) with placeholders where records must be kept.
4. Delete the auth user.
5. Record the request and its completion date.

Suggested implementation: a daily Supabase scheduled function (pg_cron, or an Edge Function on a schedule) using the service role, with each deletion logged to `audit_log`.

## Publishing client work

A client film may appear on the site only if:

- the customer ticked **portfolio consent** on the order (`orders.portfolio_consent`), **and**
- the studio has written confirmation from the listing agent that the seller and photographer permit it. Photo copyright normally sits with the photographer.

When publishing:

- remove the address and any identifying detail the client asks to hide;
- name the brokerage only with permission;
- keep the AI-assisted disclosure;
- never present demonstration work as a client project, or a client project as anything else.

Add the film to `src/content/portfolio.ts` with an accurate provenance note, and remove the demonstration labels only from the real entry.
