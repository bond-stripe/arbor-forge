import { Heading } from "@astryxdesign/core/Heading";
import { Section } from "@astryxdesign/core/Section";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { requireCustomer } from "@/lib/auth/dal";
import { addDays, todayLocal } from "@/lib/calendar";
import { getDb } from "@/lib/db";
import { listServices } from "@/lib/services";

export const metadata: Metadata = { title: "Book an appointment" };

async function Booking() {
  await requireCustomer();
  const services = listServices(getDb(), { activeOnly: true });
  return <BookingWizard services={services} minDate={addDays(todayLocal(new Date()), 1)} />;
}

export default function BookPage() {
  return (
    <Section padding={10}>
      <VStack gap={6}>
        <Heading level={1}>Book an appointment</Heading>
        <Suspense fallback={<Skeleton height={480} />}>
          <Booking />
        </Suspense>
      </VStack>
    </Section>
  );
}
