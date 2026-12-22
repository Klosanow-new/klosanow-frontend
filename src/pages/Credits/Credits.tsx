import React from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Heading,
  Icon,
  SimpleGrid,
  Skeleton,
  Spinner,
  Text,
} from "@chakra-ui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createLessonPagePath } from "../../data/pageUrl";
import { Link, useSearchParams } from "react-router-dom";
import { HiOutlineArrowDownLeft, HiOutlineArrowUpRight, HiOutlineSparkles } from "react-icons/hi2";
import { AI_CREDITS_KEY, checkCreditPurchase, getAiCredits, startCreditCheckout } from "../../api-endpoints/ai/apis";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Payment = { state: "checking" | "paid" | "failed" | "pending" | "error"; credits?: number };

/** Checks the payment when Paystack sends the tutor back with ?reference=… */
const usePaymentReturn = () => {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [reference] = React.useState(() => params.get("reference") || params.get("trxref"));
  const [payment, setPayment] = React.useState<Payment | null>(reference ? { state: "checking" } : null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    if (!reference) return;
    let stopped = false;
    const check = async () => {
      setPayment({ state: "checking" });
      let last: Payment = { state: "pending" };
      for (let i = 0; i < 5 && !stopped; i++) {
        if (i) await wait(3000);
        try {
          const res = await checkCreditPurchase(reference);
          last = { state: res.status, credits: res.credits };
        } catch {
          last = { state: "error" };
        }
        if (last.state === "paid" || last.state === "failed") break;
      }
      if (stopped) return;
      setPayment(last);
      if (last.state === "paid") {
        queryClient.invalidateQueries({ queryKey: AI_CREDITS_KEY });
        setParams({}, { replace: true });
      }
    };
    check();
    return () => {
      stopped = true;
    };
  }, [reference, attempt]);

  return { payment, retry: () => setAttempt((a) => a + 1) };
};

const Credits: React.FC = () => {
  const credits = useQuery({ queryKey: AI_CREDITS_KEY, queryFn: getAiCredits });
  const { payment, retry } = usePaymentReturn();
  const [opening, setOpening] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const data = credits.data;

  const buy = async (pack: string) => {
    setError(null);
    setOpening(pack);
    try {
      const { url } = await startCreditCheckout(pack);
      window.location.assign(url);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? "We couldn't open the payment page. Please try again.");
      setOpening(null);
    }
  };

  return (
    <Box w="full" maxW="1000px" mx="auto" px={{ base: "4", md: "6" }} py={{ base: "5", md: "8" }}>
      <Heading fontSize={{ base: "2xl", md: "3xl" }} color="ink.900">
        AI credits
      </Heading>
      <Text color="ink.500" mt="1">
        Credits pay for slides made with AI. One credit makes one slide.
      </Text>

      {payment && (
        <Alert mt="5" borderRadius="xl" status={payment.state === "paid" ? "success" : payment.state === "failed" || payment.state === "error" ? "error" : "info"}>
          {payment.state === "checking" ? <Spinner size="sm" mr="3" /> : <AlertIcon />}
          <AlertDescription flex="1">
            {payment.state === "checking" && "Confirming your payment…"}
            {payment.state === "paid" && `Payment received. ${payment.credits} credits have been added.`}
            {payment.state === "failed" && "The payment didn't go through, so no credits were added."}
            {payment.state === "pending" && "Your payment is still being confirmed. The credits will appear here once it clears."}
            {payment.state === "error" && "We couldn't check your payment. If you were charged, your credits will still be added."}
          </AlertDescription>
          {(payment.state === "pending" || payment.state === "error") && (
            <Button size="sm" variant="outline" onClick={retry}>
              Check again
            </Button>
          )}
        </Alert>
      )}

      <Flex mt="6" p={{ base: 5, md: 6 }} bg="brand.500" color="white" borderRadius="2xl" align="center" justify="space-between" gap="4" wrap="wrap">
        <Box>
          <Text fontSize="sm">Your balance</Text>
          <Skeleton isLoaded={!credits.isLoading} mt="1">
            <Text fontSize="4xl" fontWeight={800} lineHeight="1.1">
              {data ? data.balance.toLocaleString() : "–"}{" "}
              <Text as="span" fontSize="lg" fontWeight={600}>
                {data?.balance === 1 ? "credit" : "credits"}
              </Text>
            </Text>
          </Skeleton>
        </Box>
        <Button as={Link} to={createLessonPagePath} bg="white" color="brand.700" leftIcon={<HiOutlineSparkles />}>
          Create a lesson
        </Button>
      </Flex>

      {credits.isError && (
        <Alert status="error" mt="5" borderRadius="xl">
          <AlertIcon />
          <AlertDescription flex="1">We couldn't load your credits.</AlertDescription>
          <Button size="sm" variant="outline" onClick={() => credits.refetch()}>
            Try again
          </Button>
        </Alert>
      )}

      {!!data?.packs?.length && (
        <>
          <Heading fontSize="xl" color="ink.900" mt="9">
            Buy credits
          </Heading>
          {!data.canBuy && (
            <Text color="ink.500" fontSize="sm" mt="1">
              Buying credits isn't switched on yet. Please check back soon.
            </Text>
          )}
          {error && (
            <Alert status="error" mt="4" borderRadius="xl">
              <AlertIcon />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <SimpleGrid columns={{ base: 1, sm: 3 }} spacing="4" mt="4">
            {data.packs.map((p) => (
              <Box key={p.id} bg="white" border="1px solid" borderColor="ink.100" borderRadius="2xl" boxShadow="card" p="5">
                <Text color="ink.600" fontWeight={600}>
                  {p.name}
                </Text>
                <Text fontSize="2xl" fontWeight={800} color="ink.900" mt="1">
                  {p.credits} credits
                </Text>
                <Text color="ink.500" fontSize="sm">
                  About {Math.floor(p.credits / 10)} lessons of 10 slides
                </Text>
                <Button mt="5" w="full" colorScheme="brand" onClick={() => buy(p.id)} isLoading={opening === p.id} isDisabled={!data.canBuy || !!opening}>
                  Buy for {naira(p.naira)}
                </Button>
              </Box>
            ))}
          </SimpleGrid>
          <Text color="ink.500" fontSize="sm" mt="3">
            You pay on Paystack's secure page. Klosanow never sees your card details.
          </Text>
        </>
      )}

      {data && (
        <>
          <Heading fontSize="xl" color="ink.900" mt="9" mb="4">
            History
          </Heading>
          <Box bg="white" border="1px solid" borderColor="ink.100" borderRadius="2xl" overflow="hidden">
            {!data.history.length && (
              <Text p="5" color="ink.500">
                Nothing yet. Credits you buy and use will show here.
              </Text>
            )}
            {data.history.map((h, i) => (
              <Flex key={h._id} align="center" gap="3" px="5" py="3.5" borderTop={i ? "1px solid" : undefined} borderColor="ink.100">
                <Circle size="36px" bg={h.amount > 0 ? "green.50" : "ink.50"} color={h.amount > 0 ? "green.600" : "ink.600"}>
                  <Icon as={h.amount > 0 ? HiOutlineArrowDownLeft : HiOutlineArrowUpRight} />
                </Circle>
                <Box flex="1" minW="0">
                  <Text fontWeight={600} color="ink.800" noOfLines={1}>
                    {h.description}
                  </Text>
                  <Text fontSize="sm" color="ink.500">
                    {new Date(h.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · Balance {h.balanceAfter}
                  </Text>
                </Box>
                <Badge colorScheme={h.amount > 0 ? "green" : "gray"} fontSize="sm" borderRadius="md" px="2">
                  {h.amount > 0 ? "+" : "−"}
                  {Math.abs(h.amount)}
                </Badge>
              </Flex>
            ))}
          </Box>
        </>
      )}
    </Box>
  );
};

export default Credits;
