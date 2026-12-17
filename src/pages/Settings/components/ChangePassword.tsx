import { useState } from "react";
import {
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
  List,
  ListItem,
  Stack,
  Text,
} from "@chakra-ui/react";
import { HiCheckCircle, HiEye, HiEyeSlash } from "react-icons/hi2";
import { HiOutlineMinusCircle } from "react-icons/hi";
import toast from "react-hot-toast";
import { Link as RouterLink } from "react-router-dom";
import { changePasswordApi } from "src/api-endpoints/auth/auth.api";

const rules = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "An uppercase and a lowercase letter", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "A special character (@$!%*?&)", test: (p: string) => /[@$!%*?&]/.test(p) },
  { label: "No spaces", test: (p: string) => p.length > 0 && !/\s/.test(p) },
];

const PasswordField = ({
  label,
  value,
  onChange,
  autoComplete,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  error?: string;
}) => {
  const [show, setShow] = useState(false);
  return (
    <FormControl isInvalid={!!error}>
      <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
        {label}
      </FormLabel>
      <InputGroup>
        <Input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          bg="white"
          borderRadius="lg"
          h="48px"
        />
        <InputRightElement h="48px">
          <IconButton
            aria-label={show ? "Hide password" : "Show password"}
            icon={<Icon as={show ? HiEyeSlash : HiEye} />}
            variant="ghost"
            size="sm"
            onClick={() => setShow((s) => !s)}
          />
        </InputRightElement>
      </InputGroup>
      {error && <FormErrorMessage>{error}</FormErrorMessage>}
    </FormControl>
  );
};

const ChangePassword = () => {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const allRulesPass = rules.every((r) => r.test(next));
  const mismatch = confirm.length > 0 && confirm !== next;
  const canSubmit = current.length > 0 && allRulesPass && confirm === next && !saving;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    try {
      await changePasswordApi({
        currentPassword: current,
        newPassword: next,
        confirmPassword: confirm,
      });
      toast.success("Your password has been changed");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Couldn't change your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box maxW="480px" as="form" onSubmit={submit}>
      <Text fontSize="xl" fontWeight={700} color="ink.900" mb="1">
        Change password
      </Text>
      <Text fontSize="sm" color="ink.500" mb="6">
        Enter your current password, then choose a new one.
      </Text>

      <Stack spacing="5">
        <Box>
          <PasswordField
            label="Current password"
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
          />
          <Text
            as={RouterLink}
            to="/forgot-password"
            fontSize="xs"
            color="brand.600"
            fontWeight={600}
            mt="2"
            display="inline-block"
          >
            Forgot your password?
          </Text>
        </Box>

        <Box>
          <PasswordField
            label="New password"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
          />
          <List spacing="1" mt="3">
            {rules.map((r) => {
              const ok = r.test(next);
              return (
                <ListItem key={r.label} display="flex" alignItems="center" gap="2" fontSize="xs" color={ok ? "green.600" : "ink.500"}>
                  <Icon as={ok ? HiCheckCircle : HiOutlineMinusCircle} boxSize={4} />
                  {r.label}
                </ListItem>
              );
            })}
          </List>
        </Box>

        <PasswordField
          label="Confirm new password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          error={mismatch ? "The passwords don't match" : undefined}
        />

        <Button
          type="submit"
          bg="brand.500"
          color="white"
          _hover={{ bg: "brand.600" }}
          h="48px"
          borderRadius="lg"
          isLoading={saving}
          loadingText="Saving"
          isDisabled={!canSubmit}
        >
          Change password
        </Button>
      </Stack>
    </Box>
  );
};

export default ChangePassword;
