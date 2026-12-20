import { Box, Flex, SimpleGrid, Text } from "@chakra-ui/react";
import { MatricMode } from "src/api-endpoints/courses";

const OPTIONS: { value: MatricMode; title: string; text: string }[] = [
  { value: "required", title: "Required", text: "For universities: students must enter it to join." },
  { value: "optional", title: "Optional", text: "Students can add it if they have one." },
  { value: "off", title: "Don't ask", text: "Name and email only." },
];

const MatricModePicker = ({ value, onChange }: { value: MatricMode; onChange: (v: MatricMode) => void }) => (
  <SimpleGrid columns={{ base: 1, md: 3 }} spacing="3" role="radiogroup" aria-label="Matric number">
    {OPTIONS.map((o) => {
      const on = value === o.value;
      return (
        <Box
          key={o.value}
          as="button"
          type="button"
          role="radio"
          aria-checked={on}
          onClick={() => onChange(o.value)}
          textAlign="left"
          p="4"
          borderRadius="xl"
          border="1.5px solid"
          borderColor={on ? "brand.500" : "ink.200"}
          bg={on ? "brand.50" : "white"}
          transition="all 0.15s ease"
          _hover={{ borderColor: on ? "brand.500" : "ink.300" }}
          _focusVisible={{ boxShadow: "outline", outline: "none" }}
        >
          <Flex align="center" gap="2" mb="1">
            <Box
              boxSize="16px"
              borderRadius="full"
              border="2px solid"
              borderColor={on ? "brand.500" : "ink.300"}
              display="grid"
              placeItems="center"
            >
              {on && <Box boxSize="8px" borderRadius="full" bg="brand.500" />}
            </Box>
            <Text fontWeight={700} fontSize="sm" color="ink.900">
              {o.title}
            </Text>
          </Flex>
          <Text fontSize="xs" color="ink.500">
            {o.text}
          </Text>
        </Box>
      );
    })}
  </SimpleGrid>
);

export default MatricModePicker;
