import { Button, Circle, Image, Text } from "@chakra-ui/react";
import { Link, useLocation } from "react-router-dom";
import email from "../../../assets/images/email-removebg-preview.png";
import StatusScreen from "src/components/AuthLayout/StatusScreen";

type VerifyState = { emailSent?: boolean; fromSignUp?: boolean } | null;

export default function VerifySplash(): JSX.Element {
  const userEmail = localStorage.getItem("email");
  const state = useLocation().state as VerifyState;
  // Coming straight from sign-up or sign-in we know whether the email left;
  // opened any other way, assume it did.
  const emailSent = state?.emailSent !== false;
  const address = (
    <Text as="span" fontWeight={700} color="ink.800">
      {userEmail || "your email address"}
    </Text>
  );

  return (
    <StatusScreen
      visual={
        <Circle size="120px" bg="brand.50">
          <Image src={email} alt="" w="80px" />
        </Circle>
      }
      title={
        emailSent
          ? state?.fromSignUp
            ? "Check your inbox"
            : "Verify your email to sign in"
          : "We couldn't send the email"
      }
      actions={
        <Button as={Link} to="/sign-in" colorScheme="brand" h="52px">
          {emailSent ? "I've verified — sign in" : "Back to sign in"}
        </Button>
      }
    >
      {emailSent ? (
        <>
          {state?.fromSignUp
            ? "Your account is ready. "
            : "Your email address hasn't been verified yet. "}
          We sent a verification link to {address}. Open it to activate your
          account, then sign in.
          <Text mt="3" fontSize="xs" color="ink.400">
            Can&apos;t find it? Check your spam folder. Signing in again sends
            a fresh link.
          </Text>
        </>
      ) : (
        <>
          Your account for {address} needs a verification link, but we
          couldn&apos;t send it just now.
          <Text mt="3" fontSize="xs" color="ink.400">
            Please try signing in again in a few minutes. Each sign-in sends a
            new link.
          </Text>
        </>
      )}
    </StatusScreen>
  );
}
