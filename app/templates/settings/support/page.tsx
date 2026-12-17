"use client";

import { useState } from "react";
import { RiCustomerService2Line, RiSettings3Line } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { SettingsModal } from "@/components/application/settings/settings-modal";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";

export default function SupportSettingsPage() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  return (
    <AppShell
      title="Support"
      heading="Support & Help Center"
      icon={RiCustomerService2Line}
      actions={
        <Button
          variant="secondary"
          size="small"
          leadingIcon={RiSettings3Line}
          onClick={() => setSettingsOpen(true)}
        >
          Open Settings
        </Button>
      }
    >
      <section className="flex max-w-2xl flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div>
          <h2 className="text-title-2-medium text-text-primary">Contact Support</h2>
          <p className="text-body-regular text-text-secondary">
            Need help with your workspace, billing, or components? Send a message below.
          </p>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!subject.trim()) {
              toast.error("Please enter a subject");
              return;
            }
            toast.success("Support request sent", { description: subject });
            setSubject("");
            setMessage("");
          }}
        >
          <Input
            label="Subject"
            placeholder="e.g. Customizing BoardUI theme tokens"
            value={subject}
            onChange={(val) => setSubject(val)}
          />
          <Textarea
            label="Details"
            placeholder="Describe what you need help with…"
            value={message}
            onChange={(val) => setMessage(val)}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="small">
              Submit request
            </Button>
          </div>
        </form>
      </section>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </AppShell>
  );
}
