"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiDeleteBin6Line,
  RiDownload2Line,
  RiInformationLine,
  RiSearchLine,
  RiSettings3Line,
  RiSparklingLine,
} from "@remixicon/react";
import { Accordion, AccordionItem } from "@/components/base/accordion/accordion";
import { Announcement } from "@/components/base/announcement/announcement";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Counter } from "@/components/base/badges/counter";
import { StatusDot } from "@/components/base/badges/status-dot";
import { Breadcrumb, BreadcrumbItem } from "@/components/base/breadcrumb/breadcrumb";
import { Button } from "@/components/base/buttons/button";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/buttons/button-group";
import { CloseButton } from "@/components/base/buttons/close-button";
import { LinkButton } from "@/components/base/buttons/link-button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { Divider } from "@/components/base/divider/divider";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
} from "@/components/base/drawer/drawer";
import { Input } from "@/components/base/input/input";
import { InputOtp } from "@/components/base/input-otp/input-otp";
import { Kbd } from "@/components/base/kbd/kbd";
import { Meter } from "@/components/base/meter/meter";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { NumberField } from "@/components/base/number-field/number-field";
import { Pagination } from "@/components/base/pagination/pagination";
import { ProgressBar } from "@/components/base/progress/progress";
import { Radio, RadioGroup } from "@/components/base/radio/radio";
import { SearchField } from "@/components/base/search-field/search-field";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Select, SelectItem } from "@/components/base/select/select";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Slider } from "@/components/base/slider/slider";
import { SocialButton } from "@/components/base/social-button/social-button";
import { Spinner } from "@/components/base/spinner/spinner";
import { Switch } from "@/components/base/switch/switch";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";

type KitCategory = "all" | "buttons" | "inputs" | "feedback" | "navigation";

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div>
        <h2 className="text-title-3-semibold text-text-primary">{title}</h2>
        <p className="text-body-2-regular text-text-secondary">{description}</p>
      </div>
      {children}
    </section>
  );
}

/**
 * Interactive showcase of individual BoardUI base components,
 * separated from full-page templates so each primitive can be tested and customized.
 */
export function BoardUIKitShowcase({ className }: { className?: string }) {
  const [category, setCategory] = useState<KitCategory>("all");
  const [page, setPage] = useState(2);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [switchOn, setSwitchOn] = useState(true);
  const [checked, setChecked] = useState(true);
  const [radioVal, setRadioVal] = useState("pro");
  const [searchVal, setSearchVal] = useState("");
  const [textVal, setTextVal] = useState("");
  const [bioVal, setBioVal] = useState("");

  const show = (c: Exclude<KitCategory, "all">) => category === "all" || category === c;

  return (
    <div className={cx("flex flex-col gap-6", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-regular text-text-secondary">
          Individual BoardUI primitives rendered live — inspect states, keyboard navigation, and tokens.
        </p>
        <SegmentedControl
          aria-label="Filter component category"
          selectedKeys={[category]}
          onSelectionChange={(keys) => {
            const [k] = keys;
            if (k !== undefined) setCategory(String(k) as KitCategory);
          }}
        >
          <SegmentedControlItem id="all">All</SegmentedControlItem>
          <SegmentedControlItem id="buttons">Buttons</SegmentedControlItem>
          <SegmentedControlItem id="inputs">Inputs</SegmentedControlItem>
          <SegmentedControlItem id="feedback">Feedback</SegmentedControlItem>
          <SegmentedControlItem id="navigation">Overlays & Nav</SegmentedControlItem>
        </SegmentedControl>
      </div>

      {show("buttons") && (
        <SectionCard
          title="Buttons & Actions"
          description="Button variants, icon-only squares, ButtonGroup, LinkButton, CloseButton, and SocialButton."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" leadingIcon={RiAddLine}>Primary</Button>
            <Button variant="secondary" leadingIcon={RiSettings3Line}>Secondary</Button>
            <Button variant="ghost" leadingIcon={RiSparklingLine}>Ghost</Button>
            <Button variant="danger" leadingIcon={RiDeleteBin6Line}>Danger</Button>
            <Button variant="secondary" iconOnly leadingIcon={RiDownload2Line} aria-label="Download" />
            <CloseButton aria-label="Dismiss" onClick={() => toast("Dismissed")} />
            <LinkButton href="#buttons" leadingIcon={RiInformationLine}>
              Link button
            </LinkButton>
          </div>

          <Divider />

          <div className="flex flex-wrap items-center gap-4">
            <ButtonGroup>
              <ButtonGroupItem>Day</ButtonGroupItem>
              <ButtonGroupItem>Week</ButtonGroupItem>
              <ButtonGroupItem>Month</ButtonGroupItem>
            </ButtonGroup>

            <div className="flex flex-wrap items-center gap-2">
              <SocialButton brand="google" iconOnly aria-label="Google" />
              <SocialButton brand="github" iconOnly aria-label="GitHub" />
              <SocialButton brand="apple" iconOnly aria-label="Apple" />
            </div>
          </div>
        </SectionCard>
      )}

      {show("inputs") && (
        <SectionCard
          title="Inputs, Selection & Dates"
          description="Input, Textarea, SearchField, NumberField, Select, Checkbox, Radio, Switch, Slider, InputOtp, and DatePicker."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Workspace name"
              placeholder="Acme Design System"
              value={textVal}
              onChange={(v) => setTextVal(v)}
            />
            <SearchField
              label="Quick search"
              placeholder="Search tokens…"
              value={searchVal}
              onChange={(v) => setSearchVal(v)}
            />
            <NumberField label="Seat limit" defaultValue={12} minValue={1} maxValue={100} />
            <Select label="Default region" defaultSelectedKey="us">
              <SelectItem id="us">US East</SelectItem>
              <SelectItem id="eu">EU West</SelectItem>
              <SelectItem id="me">Middle East</SelectItem>
            </Select>
            <Textarea
              label="Notes"
              placeholder="Add implementation notes…"
              value={bioVal}
              onChange={(v) => setBioVal(v)}
            />
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-body-medium text-text-primary">Target launch date</span>
                <DatePicker />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-body-medium text-text-primary">Verification code</span>
                <InputOtp length={6} aria-label="OTP" />
              </div>
            </div>
          </div>

          <Divider />

          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex flex-col gap-3">
              <Checkbox isSelected={checked} onChange={setChecked}>
                Enable semantic tokens
              </Checkbox>
              <Switch isSelected={switchOn} onChange={setSwitchOn}>
                Auto-sync components
              </Switch>
            </div>

            <RadioGroup
              aria-label="Plan tier"
              value={radioVal}
              onChange={setRadioVal}
              className="flex flex-col gap-2"
            >
              <Radio value="starter">Starter</Radio>
              <Radio value="pro">Pro</Radio>
              <Radio value="enterprise">Enterprise</Radio>
            </RadioGroup>

            <Slider label="Opacity" defaultValue={75} minValue={0} maxValue={100} />
          </div>
        </SectionCard>
      )}

      {show("feedback") && (
        <SectionCard
          title="Badges, Avatars & Feedback"
          description="Chip, Counter, StatusDot, Avatar, Spinner, ProgressBar, Meter, Skeleton, Kbd, and Announcement."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Chip variant="bold" color="blue">Bold Blue</Chip>
            <Chip variant="subtle" color="lime">Subtle Lime</Chip>
            <Chip variant="subtle" color="purple">Purple</Chip>
            <Chip variant="subtle" color="rose">Rose</Chip>
            <Counter>12</Counter>
            <StatusDot color="green" />
            <StatusDot color="yellow" />
            <StatusDot color="indigo" />
            <Avatar alt="Sara Hassan" initials="SH" size="sm" />
            <Avatar alt="Omar Khalid" initials="OK" size="md" color="blue" />
            <Spinner size="md" />
            <Kbd>⌘K</Kbd>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ProgressBar label="Sync progress" value={68} />
            <Meter label="Storage quota" value={54} variant="dashes" tone="accent" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl border border-separator-border p-4">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3 rounded-md" />
                <Skeleton className="h-3 w-1/2 rounded-md" />
              </div>
            </div>
            <Announcement
              title="BoardUI Kit"
              description="All individual primitives isolated under /boardui/kit."
            />
          </div>
        </SectionCard>
      )}

      {show("navigation") && (
        <SectionCard
          title="Navigation, Accordions & Overlays"
          description="Breadcrumb, Pagination, Tabs, Accordion, Tooltip, Modal, and Drawer."
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Breadcrumb>
              <BreadcrumbItem href="/boardui">BoardUI</BreadcrumbItem>
              <BreadcrumbItem href="/boardui/kit">Kit</BreadcrumbItem>
              <BreadcrumbItem>Primitives</BreadcrumbItem>
            </Breadcrumb>

            <Pagination page={page} totalPages={8} onChange={setPage} />
          </div>

          <Tabs defaultSelectedKey="t1" className="flex flex-col gap-3">
            <TabList aria-label="Sample tabs">
              <Tab id="t1">Overview</Tab>
              <Tab id="t2">Tokens</Tab>
              <Tab id="t3">Usage</Tab>
            </TabList>
            <TabPanel id="t1" className="text-body-regular text-text-secondary">
              Built on React Aria with BoardUI semantic tokens and composite typography.
            </TabPanel>
            <TabPanel id="t2" className="text-body-regular text-text-secondary">
              Colors adapt automatically between light and .dark modes.
            </TabPanel>
            <TabPanel id="t3" className="text-body-regular text-text-secondary">
              Import directly from @/components/base/* and @/components/custom/*.
            </TabPanel>
          </Tabs>

          <Accordion variant="contained">
            <AccordionItem id="a1" title="How are BoardUI components styled?">
              Every component uses semantic tokens in styles/theme.css and composite typography utilities in styles/typography.css.
            </AccordionItem>
            <AccordionItem id="a2" title="How do I customize them?">
              All source files live directly in components/base/, components/application/, and components/custom/.
            </AccordionItem>
          </Accordion>

          <div className="flex flex-wrap items-center gap-3">
            <TooltipTrigger>
              <Button variant="secondary" leadingIcon={RiSearchLine}>
                Hover for Tooltip
              </Button>
              <Tooltip>BoardUI React Aria Tooltip</Tooltip>
            </TooltipTrigger>

            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>

            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Open Drawer
            </Button>
          </div>

          <Modal isOpen={modalOpen} onOpenChange={setModalOpen}>
            {({ close }) => (
              <>
                <ModalHeader
                  title="BoardUI Modal"
                  description="Accessible dialog with focus trap and scroll fade."
                />
                <ModalBody>
                  <p className="text-body-regular text-text-secondary">
                    Use Modal for confirmations, forms, and focused workflows.
                  </p>
                </ModalBody>
                <ModalFooter>
                  <Button variant="secondary" onClick={close}>Close</Button>
                  <Button
                    variant="primary"
                    leadingIcon={RiCheckLine}
                    onClick={() => {
                      toast.success("Confirmed");
                      close();
                    }}
                  >
                    Confirm
                  </Button>
                </ModalFooter>
              </>
            )}
          </Modal>

          <Drawer isOpen={drawerOpen} onOpenChange={setDrawerOpen}>
            {({ close }) => (
              <>
                <DrawerHeader
                  title="BoardUI Drawer"
                  description="Slide-over panel for filters, details, and inspectors."
                />
                <DrawerBody>
                  <p className="text-body-regular text-text-secondary">
                    Drawers share ModalHeader, ModalBody, and ModalFooter semantics.
                  </p>
                </DrawerBody>
                <DrawerFooter>
                  <Button variant="secondary" onClick={close}>Done</Button>
                </DrawerFooter>
              </>
            )}
          </Drawer>
        </SectionCard>
      )}
    </div>
  );
}
