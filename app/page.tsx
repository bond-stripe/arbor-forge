import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function Home() {
  return (
    <VStack
      as="main"
      minHeight="100svh"
      hAlign="center"
      vAlign="center"
      padding={6}
      gap={4}
    >
      <Heading level={1} type="display-3" justify="center">
        Arbor Forge
      </Heading>
      <Text as="p" color="secondary" justify="center">
        A starting point for building with Astryx.
      </Text>
      <Link href="https://astryx.atmeta.com/docs" isStandalone hasUnderline>
        Astryx documentation
      </Link>
    </VStack>
  );
}
