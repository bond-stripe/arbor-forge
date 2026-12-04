import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Section } from "@astryxdesign/core/Section";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { io } from "next/cache";
import { Suspense } from "react";
import { getDb } from "@/lib/db";
import { formatCents } from "@/lib/pricing";
import { listServices } from "@/lib/services";

async function ServiceList() {
  // node:sqlite is synchronous; io() keeps this query out of the prerendered shell.
  await io();
  const services = listServices(getDb(), { activeOnly: true });
  return (
    <List hasDividers>
      {services.map((s) => (
        <ListItem
          key={s.id}
          label={s.name}
          description={s.description}
          endContent={<Text type="code">{formatCents(s.priceCents)}</Text>}
        />
      ))}
    </List>
  );
}

export default function Home() {
  return (
    <VStack gap={0}>
      <Section padding={10} dividers={["bottom"]}>
        <VStack gap={4} hAlign="start" maxWidth={720}>
          <Heading level={1} type="display-2">
            Arbor Forge
          </Heading>
          <Text type="large" color="secondary">
            Pacific Northwest tree care — trimming, removals and certified arborist advice, booked online.
          </Text>
          <Button href="/book" variant="primary" size="lg" label="Book an appointment" />
        </VStack>
      </Section>
      <Section padding={10}>
        <VStack gap={4} maxWidth={720}>
          <Heading level={2}>Services</Heading>
          <Text color="secondary">Weekend appointments add a 25% premium.</Text>
          <Suspense fallback={<Skeleton height={240} />}>
            <ServiceList />
          </Suspense>
        </VStack>
      </Section>
    </VStack>
  );
}
