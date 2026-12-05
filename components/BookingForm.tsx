"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Calendar, type ISODateString } from "@astryxdesign/core/Calendar";
import { Card } from "@astryxdesign/core/Card";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useActionState, useState, useTransition } from "react";
import { createBooking, loadAvailability, type BookingState, type SlotOption } from "@/app/(site)/book/actions";
import { PriceSummary } from "@/components/PriceSummary";
import { isWeekend } from "@/lib/calendar";
import { computePrice, formatCents } from "@/lib/pricing";
import type { Service } from "@/lib/services";

type Props = { services: Service[]; minDate: string };

export function BookingForm({ services, minDate }: Props) {
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [loadingSlots, startLoadingSlots] = useTransition();

  const refreshSlots = (nextServiceId: number | null, nextDate: string | null) => {
    if (nextServiceId === null || nextDate === null) {
      setSlots([]);
      return;
    }
    startLoadingSlots(async () => setSlots(await loadAvailability(nextServiceId, nextDate)));
  };

  // Changing the service or date clears the chosen time and reloads availability.
  const chooseService = (id: number) => {
    setServiceId(id);
    setSlot(null);
    refreshSlots(id, date);
  };
  const chooseDate = (value: string) => {
    setDate(value);
    setSlot(null);
    refreshSlots(serviceId, value);
  };

  const [state, formAction, pending] = useActionState(async (prev: BookingState, form: FormData) => {
    form.set("serviceId", String(serviceId ?? ""));
    form.set("date", date ?? "");
    form.set("slot", slot ?? "");
    form.set("address", address);
    form.set("notes", notes);
    const result = await createBooking(prev, form);
    // A failed booking (e.g. the slot was just taken) refreshes the times.
    if (result.error && serviceId !== null && date !== null) setSlots(await loadAvailability(serviceId, date));
    return result;
  }, {});

  const service = services.find((s) => s.id === serviceId) ?? null;
  const price = service && date ? computePrice(service.priceCents, date) : null;
  const canSubmit = service !== null && date !== null && slot !== null && address.trim() !== "";

  return (
    <form action={formAction}>
      <VStack gap={8}>
        <VStack gap={3}>
          <Heading level={2}>1. Choose a service</Heading>
          <Grid columns={{ minWidth: 260 }} gap={3}>
            {services.map((s) => (
              <SelectableCard key={s.id} label={s.name} isSelected={s.id === serviceId} onChange={() => chooseService(s.id)}>
                <VStack gap={1}>
                  <Text weight="bold">{s.name}</Text>
                  <Text type="supporting">{s.description}</Text>
                  <Text type="code">{formatCents(s.priceCents)}</Text>
                </VStack>
              </SelectableCard>
            ))}
          </Grid>
        </VStack>

        <VStack gap={3}>
          <Heading level={2}>2. Pick a date and time</Heading>
          <Text color="secondary">
            Weekdays 8 AM–4 PM. Weekends 10 AM–4 PM, <Text color="accent" weight="bold">with a 25% weekend premium</Text>.
          </Text>
          <HStack gap={8} wrap="wrap" vAlign="start">
            <Calendar min={minDate as ISODateString} value={date as ISODateString | null} onChange={(value: ISODateString) => chooseDate(value)} />
            <VStack gap={3}>
              {date === null ? (
                <Text color="secondary">Select a date to see available times.</Text>
              ) : service === null ? (
                <Text color="secondary">Choose a service to see available times.</Text>
              ) : loadingSlots ? (
                <Spinner label="Loading times" />
              ) : slots.some((s) => s.available) ? (
                <ToggleButtonGroup
                  label="Time slot"
                  type="single"
                  orientation="vertical"
                  value={slot}
                  onChange={(value: string | string[] | null) => setSlot(typeof value === "string" ? value : null)}
                >
                  {slots.map((s) => (
                    <ToggleButton key={s.slot} value={s.slot} label={s.available ? s.label : `${s.label} — booked`} isDisabled={!s.available} />
                  ))}
                </ToggleButtonGroup>
              ) : (
                <Text color="secondary">No times left on this day. Try another date.</Text>
              )}
              {date !== null && isWeekend(date) ? <Text type="supporting">Weekend +25%</Text> : null}
            </VStack>
          </HStack>
        </VStack>

        <VStack gap={3}>
          <Heading level={2}>3. Job details</Heading>
          <FormLayout defaultOptionality="required">
            <TextInput label="Job address" value={address} onChange={setAddress} autoComplete="street-address" />
            <TextArea label="Notes for the crew" value={notes} onChange={setNotes} isOptional rows={3} />
          </FormLayout>
        </VStack>

        <Card padding={6} maxWidth={480}>
          <VStack gap={4}>
            <Heading level={3}>Summary</Heading>
            {service && price ? (
              <PriceSummary serviceName={service.name} price={price} />
            ) : (
              <Text color="secondary">Choose a service and date to see the price.</Text>
            )}
            {state.error ? <Banner status="error" title={state.error} /> : null}
            <Button type="submit" variant="primary" label="Continue to payment" isLoading={pending} isDisabled={!canSubmit} width="100%" />
          </VStack>
        </Card>
      </VStack>
    </form>
  );
}
