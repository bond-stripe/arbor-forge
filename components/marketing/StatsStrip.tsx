import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { STATS } from "@/lib/marketing-content";

/** Four headline numbers under the hero. */
export function StatsStrip() {
  return (
    <Section padding={8} dividers={["bottom"]}>
      <Grid columns={{ minWidth: 180 }} gap={6}>
        {STATS.map((s) => (
          <VStack key={s.label} gap={1} hAlign="center">
            <Heading level={2} justify="center">
              {s.value}
            </Heading>
            <Text color="secondary" justify="center">
              {s.label}
            </Text>
          </VStack>
        ))}
      </Grid>
    </Section>
  );
}
