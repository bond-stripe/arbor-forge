import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Overlay } from "@astryxdesign/core/Overlay";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import Image from "next/image";
import type { CSSProperties } from "react";
import { CanopyBand } from "@/components/CanopyBand";
import { FOUNDED_YEAR, PHOTOS } from "@/lib/marketing-content";

// Same image fit as the Astryx centered-hero template.
const cover: CSSProperties = { objectFit: "cover" };

/** Full-width photo hero: the maples behind a dark scrim, copy and the two calls to action on top. */
export function Hero() {
  return (
    <Overlay
      scrim="dark"
      align="center"
      content={
        <CanopyBand>
          <VStack gap={5} hAlign="start" maxWidth={680} padding={10}>
            <Heading level={1} type="display-2">
              Pacific Northwest tree care since {FOUNDED_YEAR}
            </Heading>
            <Text type="large">Certified arborists · Licensed &amp; insured · Free estimates</Text>
            <HStack gap={3} wrap="wrap">
              <Button href="/book" variant="primary" size="lg" label="Book today" />
              <Button href="/services" variant="secondary" size="lg" label="Our services" />
            </HStack>
          </VStack>
        </CanopyBand>
      }
    >
      <Image src={PHOTOS.hero.src} alt={PHOTOS.hero.alt} fill priority sizes="100vw" style={cover} />
      {/* Gives the hero its height; the photo and scrim fill it. */}
      <VStack minHeight="min(78dvh, 760px)" />
    </Overlay>
  );
}
