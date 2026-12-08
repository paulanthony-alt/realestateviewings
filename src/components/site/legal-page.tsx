import type { ReactNode } from "react";
import { site } from "@/config/site";
import { Notice, PageIntro } from "./section";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageIntro label="Legal" title={title} />
      <div className="frame grid gap-12 pb-28 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-28">
            <Notice title="Provisional draft" tone="warning">
              This document is a working draft prepared for the business owner. It has not been reviewed by an attorney
              and must be reviewed and approved before commercial launch.
            </Notice>
            <p className="label mt-6 text-ash">
              {site.legal.lastReviewed ? `Last reviewed ${site.legal.lastReviewed}` : "Not yet reviewed"}
            </p>
          </div>
        </aside>
        <div className="prose-studio lg:col-span-8 lg:col-start-5">{children}</div>
      </div>
    </>
  );
}
