import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { MapleScene } from "@/components/pixel/MapleScene";
import { SandBand } from "@/components/SandBand";

export default function Splash() {
  return (
    <SandBand>
      <Section padding={10} minHeight="85dvh">
        <HStack gap={10} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={5} hAlign="start" maxWidth={560}>
            <Heading level={1} type="display-2">
              Tree care, one branch at a time.
            </Heading>
            <Text type="large" color="secondary">
              Pacific Northwest trimming, removals and certified arborist advice. Book online in a minute.
            </Text>
            <HStack gap={3} wrap="wrap">
              <Button href="/book" variant="primary" size="lg" label="Book today" />
              <Button href="/services" variant="secondary" size="lg" label="Our services" />
            </HStack>
          </VStack>
          <VStack width="100%" maxWidth={560}>
            <MapleScene />
          </VStack>
        </HStack>
      </Section>
    </SandBand>
  );
}
