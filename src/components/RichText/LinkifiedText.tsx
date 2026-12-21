import { Link, Text, TextProps } from "@chakra-ui/react";

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

/** Plain text with line breaks kept and web addresses turned into links. */
const LinkifiedText = ({ children, ...rest }: { children: string } & TextProps) => (
  <Text whiteSpace="pre-wrap" wordBreak="break-word" {...rest}>
    {children.split(URL_RE).map((part, i) =>
      i % 2 === 1 ? (
        <Link key={i} href={part} isExternal color="brand.600" textDecoration="underline">
          {part}
        </Link>
      ) : (
        part
      ),
    )}
  </Text>
);

export default LinkifiedText;
