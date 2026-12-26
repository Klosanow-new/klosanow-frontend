import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  Box,
  Button,
  Circle,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Icon,
  Link,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { Link as RouteLink, useNavigate, useSearchParams } from "react-router-dom";
import { HiOutlineAcademicCap, HiOutlineBookOpen, HiOutlinePresentationChartBar } from "react-icons/hi2";
import { hasPendingJoin } from "src/utils/constant";
import { useFormik } from "formik";
import toast from "react-hot-toast";
import { AxiosError } from "axios";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { SignUpSchema } from "../schema/auth.schema";
import { signUpApi } from "../../../api-endpoints/auth/auth.api";
import { SignUpValues } from "../../../types/auth/authInterface";
import AuthLayout from "src/components/AuthLayout/AuthLayout";
import { PasswordField, TextField } from "src/components/AuthLayout/fields";

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const MyPhoneInput = PhoneInput.default ? PhoneInput.default : PhoneInput;

type AccountType = "student" | "tutor";

const CHOICES: { id: AccountType; title: string; text: string; icon: typeof HiOutlineBookOpen }[] = [
  {
    id: "student",
    title: "I'm a student",
    text: "Join your tutor's courses, watch lessons, take quizzes and ask questions.",
    icon: HiOutlineBookOpen,
  },
  {
    id: "tutor",
    title: "I'm a tutor",
    text: "Create courses and video lessons, track attendance, set quizzes and answer student questions.",
    icon: HiOutlinePresentationChartBar,
  },
];

export default function SignUp() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const joining = hasPendingJoin();
  const asParam = params.get("as");
  const [accountType, setAccountType] = useState<AccountType | null>(
    joining ? "student" : asParam === "tutor" || asParam === "student" ? asParam : null
  );

  const { mutate, isLoading } = useMutation(signUpApi, {
    onSuccess: (data) => {
      const emailSent =
        (data as { data?: { emailSent?: boolean } })?.data?.emailSent !== false;
      navigate("/please-verify", { state: { emailSent, fromSignUp: true } });
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || error?.message);
    },
  });

  const formik = useFormik<SignUpValues>({
    initialValues: {
      firstName: "",
      lastName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
    },
    validationSchema: SignUpSchema,
    onSubmit: (values) => {
      const payload = {
        ...values,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
      };
      localStorage.setItem("email", payload.email);
      mutate({ ...payload, accountType: accountType ?? "student" });
    },
  });

  const err = (field: keyof SignUpValues) =>
    formik.touched[field] && formik.errors[field];

  const bind = (field: keyof SignUpValues) => ({
    name: field,
    value: formik.values[field],
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    error: err(field),
  });

  const footer = (
    <>
      Already have an account?{" "}
      <Link as={RouteLink} to="/sign-in" color="brand.600" fontWeight={700}>
        Sign in
      </Link>
    </>
  );

  if (!accountType)
    return (
      <AuthLayout
        eyebrow="Get started — it's free"
        title="How will you use Klosanow?"
        subtitle="Pick one to get started. You can change this later in Settings."
        footer={footer}
      >
        <Stack spacing="3" role="radiogroup" aria-label="Account type">
          {CHOICES.map((c) => (
            <Flex
              key={c.id}
              as="button"
              type="button"
              role="radio"
              aria-checked={false}
              onClick={() => setAccountType(c.id)}
              textAlign="left"
              align="center"
              gap="4"
              p="5"
              borderRadius="2xl"
              border="2px solid"
              borderColor="ink.100"
              bg="white"
              _hover={{ borderColor: "brand.400", bg: "brand.50" }}
              transition="all 0.15s"
            >
              <Circle size="52px" bg="brand.50" color="brand.600" flexShrink={0}>
                <Icon as={c.icon} boxSize={6} />
              </Circle>
              <Box>
                <Text fontWeight={800} fontSize="md" color="ink.900">
                  {c.title}
                </Text>
                <Text fontSize="sm" color="ink.600" mt="0.5">
                  {c.text}
                </Text>
              </Box>
            </Flex>
          ))}
        </Stack>
      </AuthLayout>
    );

  const chosen = CHOICES.find((c) => c.id === accountType)!;

  return (
    <AuthLayout
      eyebrow={joining ? "You're joining a course" : "Get started — it's free"}
      title={accountType === "tutor" ? "Create your tutor account" : "Create your student account"}
      subtitle={
        joining
          ? "Create your account and you'll go straight to the course to finish joining."
          : chosen.text
      }
      footer={footer}
    >
      <Box as="form" onSubmit={formik.handleSubmit} noValidate>
        <Stack spacing="5">
          {!joining && (
            <Flex align="center" justify="space-between" bg="brand.50" borderRadius="xl" px="4" py="2.5">
              <Flex align="center" gap="2" color="brand.700">
                <Icon as={accountType === "tutor" ? HiOutlineAcademicCap : HiOutlineBookOpen} boxSize={5} />
                <Text fontSize="sm" fontWeight={700}>
                  {accountType === "tutor" ? "Tutor account" : "Student account"}
                </Text>
              </Flex>
              <Button size="xs" variant="ghost" color="brand.700" onClick={() => setAccountType(null)}>
                Change
              </Button>
            </Flex>
          )}
          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing="4">
            <TextField
              label="First name"
              autoComplete="given-name"
              placeholder="Ada"
              {...bind("firstName")}
            />
            <TextField
              label="Last name"
              autoComplete="family-name"
              placeholder="Obi"
              {...bind("lastName")}
            />
          </SimpleGrid>
          <TextField
            label="Username"
            autoComplete="username"
            placeholder="adaobi"
            {...bind("username")}
          />
          <TextField
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...bind("email")}
          />

          <FormControl isInvalid={!!err("phoneNumber")}>
            <FormLabel htmlFor="phoneNumber">Phone number</FormLabel>
            <Box
              sx={{
                ".react-tel-input .form-control": {
                  width: "100%",
                  height: "48px",
                  borderRadius: "14px",
                  borderColor: "var(--chakra-colors-ink-200)",
                  fontSize: "14px",
                  fontFamily: "inherit",
                },
                ".react-tel-input .form-control:focus": {
                  borderColor: "var(--chakra-colors-brand-500)",
                  boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)",
                },
                ".react-tel-input .flag-dropdown": {
                  borderRadius: "14px 0 0 14px",
                  borderColor: "var(--chakra-colors-ink-200)",
                  background: "var(--chakra-colors-ink-50)",
                },
                ".react-tel-input .selected-flag": {
                  borderRadius: "14px 0 0 14px",
                },
              }}
            >
              <MyPhoneInput
                country="ng"
                regions={["africa"]}
                inputProps={{ id: "phoneNumber", name: "phoneNumber" }}
                value={formik.values.phoneNumber}
                onChange={(value: string) =>
                  formik.setFieldValue("phoneNumber", value)
                }
                onBlur={formik.handleBlur("phoneNumber")}
              />
            </Box>
            {err("phoneNumber") && (
              <FormErrorMessage fontSize="xs">
                {err("phoneNumber")}
              </FormErrorMessage>
            )}
          </FormControl>

          <PasswordField
            label="Password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            {...bind("password")}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            {...bind("confirmPassword")}
          />

          <Button
            type="submit"
            colorScheme="brand"
            h="52px"
            w="full"
            isLoading={isLoading}
            loadingText="Creating account"
            isDisabled={!(formik.dirty && formik.isValid)}
          >
            Create account
          </Button>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
