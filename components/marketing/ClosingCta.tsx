import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Overlay } from "@astryxdesign/core/Overlay";
import { VStack } from "@astryxdesign/core/VStack";
import Image from "next/image";
import type { CSSProperties } from "react";
import { CanopyBand } from "@/components/CanopyBand";
import { PHOTOS } from "@/lib/marketing-content";

const cover: CSSProperties = { objectFit: "cover" };

/** Last call to action over the planting photo. */
export function ClosingCta() {
  return (
    <Overlay
      scrim="dark"
      align="center"
      content={
        <CanopyBand>
          <VStack gap={4} hAlign="center" padding={8}>
            <Heading level={2} justify="center">
              Ready when your trees are.
            </Heading>
            <Button href="/book" variant="primary" size="lg" label="Book today" />
          </VStack>
        </CanopyBand>
      }
    >
      <Image src={PHOTOS.planting.src} alt={PHOTOS.planting.alt} fill sizes="100vw" style={cover} />
      <VStack minHeight={360} />
    </Overlay>
  );
}
