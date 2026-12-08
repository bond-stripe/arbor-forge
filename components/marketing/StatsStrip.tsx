import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { STATS } from "@/lib/marketing-content";

/**
 * Four stat tiles under the hero: a large semibold value over a
 * sentence-case label, each in its own card so the pairs never run together.
 */
export function StatsStrip() {
  return (
    <Section padding={8}>
      <Grid columns={{ minWidth: 200 }} gap={4}>
        {STATS.map((s) => (
          <Card key={s.label} padding={6} data-stat-tile="">
            <VStack gap={1} hAlign="center">
              <Text size="4xl" weight="semibold" justify="center">
                {s.value}
              </Text>
              <Text color="secondary" justify="center">
                {s.label}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>
    </Section>
  );
}
