"use client";

import { useState } from "react";
import { RiDeleteBin6Line, RiMailSendLine, RiUserAddLine, RiGroupLine } from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { StatusDot } from "@/components/base/badges/status-dot";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import { toast } from "@/components/base/toast/toast";
import { cx } from "@/utils/cx";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Editor" | "Viewer";
  status: "Active" | "Invited";
}

const DEFAULT_MEMBERS: TeamMember[] = [
  { id: "tm-1", name: "Sara Hassan", email: "sara@boardui.dev", role: "Owner", status: "Active" },
  { id: "tm-2", name: "Omar Khalid", email: "omar@boardui.dev", role: "Admin", status: "Active" },
  { id: "tm-3", name: "Lina Mansour", email: "lina@boardui.dev", role: "Editor", status: "Active" },
  { id: "tm-4", name: "Ziad Adel", email: "ziad@boardui.dev", role: "Viewer", status: "Invited" },
];

export interface TeamManagementPanelProps {
  title?: string;
  subtitle?: string;
  initialMembers?: TeamMember[];
  className?: string;
}

/**
 * Reusable Team Management panel with invite modal and member removal.
 */
export function TeamManagementPanel({
  title = "Team Members",
  subtitle = "Invite collaborators, manage roles, or remove access.",
  initialMembers = DEFAULT_MEMBERS,
  className,
}: TeamManagementPanelProps) {
  const [members, setMembers] = useState<TeamMember[]>(initialMembers);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("Editor");

  const handleInvite = () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error("Email is required");
      return;
    }
    const cleanName = name.trim() || cleanEmail.split("@")[0];
    const newMember: TeamMember = {
      id: `tm-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      role,
      status: "Invited",
    };
    setMembers((prev) => [newMember, ...prev]);
    setName("");
    setEmail("");
    setRole("Editor");
    setInviteOpen(false);
    toast.success("Invitation sent", { description: `${cleanName} (${cleanEmail}) invited as ${role}` });
  };

  const handleDelete = (member: TeamMember) => {
    setMembers((prev) => prev.filter((m) => m.id !== member.id));
    toast("Member removed", { description: `${member.name} was removed from the team.` });
  };

  return (
    <section
      className={cx(
        "flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiGroupLine className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-title-2-medium text-text-primary">{title}</h2>
            <p className="text-body-regular text-text-secondary">{subtitle}</p>
          </div>
        </div>

        <Button
          variant="primary"
          size="small"
          leadingIcon={RiUserAddLine}
          onClick={() => setInviteOpen(true)}
        >
          Invite member
        </Button>
      </div>

      <div className="flex flex-col divide-y divide-separator-border rounded-2xl border border-separator-border bg-background-secondary-default">
        {members.length === 0 ? (
          <p className="p-6 text-center text-body-regular text-text-tertiary">
            No team members yet. Invite someone to get started.
          </p>
        ) : (
          members.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Avatar
                  alt={member.name}
                  initials={member.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                  size="sm"
                />
                <div>
                  <p className="text-body-medium text-text-primary">{member.name}</p>
                  <p className="text-body-2-regular text-text-secondary">{member.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Chip variant="subtle" color={member.role === "Owner" ? "purple" : "neutral"}>
                  {member.role}
                </Chip>
                <Chip variant="subtle" color={member.status === "Active" ? "lime" : "yellow"}>
                  <span className="inline-flex items-center gap-1.5">
                    <StatusDot
                      halo={false}
                      color={member.status === "Active" ? "green" : "yellow"}
                    />
                    {member.status}
                  </span>
                </Chip>
                <Button
                  variant="ghost"
                  size="small"
                  iconOnly
                  leadingIcon={RiDeleteBin6Line}
                  aria-label={`Remove ${member.name}`}
                  onClick={() => handleDelete(member)}
                />
              </div>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={inviteOpen} onOpenChange={setInviteOpen}>
        {({ close }) => (
          <>
            <ModalHeader
              title="Invite team member"
              description="Send a workspace invite and assign an initial role."
            />
            <ModalBody className="flex flex-col gap-4">
              <Input
                label="Full name"
                placeholder="e.g. Nadia Karim"
                value={name}
                onChange={(val) => setName(val)}
              />
              <Input
                label="Email address"
                type="email"
                placeholder="nadia@company.com"
                value={email}
                onChange={(val) => setEmail(val)}
              />
              <Select
                label="Role"
                selectedKey={role}
                onSelectionChange={(key) => {
                  if (key) setRole(String(key) as TeamMember["role"]);
                }}
              >
                <SelectItem id="Admin">Admin</SelectItem>
                <SelectItem id="Editor">Editor</SelectItem>
                <SelectItem id="Viewer">Viewer</SelectItem>
              </Select>
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                leadingIcon={RiMailSendLine}
                onClick={handleInvite}
              >
                Send invite
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </section>
  );
}
