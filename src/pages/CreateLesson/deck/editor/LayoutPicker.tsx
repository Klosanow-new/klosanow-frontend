import React from "react";
import { Box, SimpleGrid, Text } from "@chakra-ui/react";
import CanvasSlideView from "../render/CanvasSlideView";
import { LAYOUTS, LayoutId, buildSlide } from "../templates";

/** Thumbnails of every layout in a theme. Built once per theme. */
const LayoutPicker = ({ themeId, onPick, columns = 3 }: { themeId: string; onPick: (l: LayoutId) => void; columns?: number }) => {
  const previews = React.useMemo(() => LAYOUTS.map((l) => ({ ...l, slide: buildSlide(themeId, l.id) })), [themeId]);
  return (
    <SimpleGrid columns={columns} spacing="3">
      {previews.map((p) => (
        <Box key={p.id} as="button" type="button" textAlign="left" onClick={() => onPick(p.id)} role="group">
          <Box borderRadius="md" overflow="hidden" border="1px solid" borderColor="ink.200" _groupHover={{ borderColor: "brand.400", boxShadow: "0 0 0 2px var(--chakra-colors-brand-100)" }} transition="all 0.12s" pointerEvents="none">
            <CanvasSlideView slide={p.slide} editor />
          </Box>
          <Text fontSize="xs" color="ink.600" mt="1" fontWeight={600} noOfLines={1}>
            {p.name}
          </Text>
        </Box>
      ))}
    </SimpleGrid>
  );
};

export default LayoutPicker;
