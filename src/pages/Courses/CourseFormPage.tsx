import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Heading,
  Icon,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { HiArrowLeft, HiOutlinePhoto, HiOutlineTrash } from "react-icons/hi2";
import toast from "react-hot-toast";
import {
  CourseInput,
  MatricMode,
  apiError,
  courseKey,
  createCourse,
  getCourse,
  updateCourse,
} from "src/api-endpoints/courses";
import { coursePageUrl, coursesPagePath } from "src/data/pageUrl";
import { FileUploadResponseStatus, renameForUpload, uploadFile } from "src/utils/file-upload";
import CourseCover from "./components/CourseCover";
import MatricModePicker from "./components/MatricModePicker";

const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p={{ base: 5, md: 7 }}>
    <Text fontWeight={700} fontSize="lg" color="ink.900">
      {title}
    </Text>
    {hint && (
      <Text fontSize="sm" color="ink.500" mt="1">
        {hint}
      </Text>
    )}
    <Box mt="5">{children}</Box>
  </Box>
);

const CourseFormPage = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const existing = useQuery({
    queryKey: courseKey(id || ""),
    queryFn: () => getCourse(id as string),
    enabled: isEdit,
  });

  const [form, setForm] = useState<Required<Pick<CourseInput, "code" | "title" | "description" | "coverUrl" | "coverSize">> & { matricNumber: MatricMode }>({
    code: "",
    title: "",
    description: "",
    coverUrl: "",
    coverSize: 0,
    matricNumber: "optional",
  });
  const [touched, setTouched] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const c = existing.data;
    if (!c) return;
    setForm({
      code: c.code || "",
      title: c.title || "",
      description: c.description || "",
      coverUrl: c.coverUrl || "",
      coverSize: c.coverSize || 0,
      matricNumber: c.matricNumber || "optional",
    });
  }, [existing.data]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const titleError = touched && !form.title.trim() ? "Give your course a title" : "";

  const onPickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file (JPG or PNG)");
    if (file.size > 5 * 1024 * 1024) return toast.error("That image is over 5 MB. Choose a smaller one.");
    setUploading(true);
    try {
      const res = await uploadFile(renameForUpload(file, "course"));
      if (res?.status !== FileUploadResponseStatus.Success || !res.data) throw new Error();
      setForm((f) => ({ ...f, coverUrl: res.data!.url, coverSize: res.data!.size }));
    } catch {
      toast.error("Couldn't upload the image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const saved = isEdit ? await updateCourse(id as string, form) : await createCourse(form);
      await queryClient.invalidateQueries(["courses"]);
      toast.success(isEdit ? "Course updated" : "Course created");
      navigate(coursePageUrl(saved._id), { replace: true });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && existing.isLoading) {
    return (
      <Flex justify="center" py="24">
        <Spinner color="brand.500" />
      </Flex>
    );
  }

  return (
    <Box as="form" onSubmit={onSubmit} w="full" maxW="820px" mx="auto" px={{ base: "4", md: "6" }} py={{ base: "5", md: "8" }}>
      <Button
        as={Link}
        to={isEdit ? coursePageUrl(id as string) : coursesPagePath}
        variant="ghost"
        size="sm"
        leftIcon={<HiArrowLeft />}
        mb="4"
        ml="-2"
        color="ink.600"
      >
        {isEdit ? "Back to course" : "Courses"}
      </Button>
      <Heading as="h1" fontSize={{ base: "2xl", md: "3xl" }}>
        {isEdit ? "Course details" : "New course"}
      </Heading>
      <Text color="ink.500" fontSize="sm" mt="1" mb="8">
        {isEdit
          ? "Changes show straight away for you and your students."
          : "Set up the classroom first. You'll add lessons to it next."}
      </Text>

      <Stack spacing="5">
        <Section title="About the course">
          <Stack spacing="5">
            <Flex gap="4" direction={{ base: "column", sm: "row" }}>
              <FormControl maxW={{ sm: "200px" }}>
                <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
                  Course code
                </FormLabel>
                <Input
                  value={form.code}
                  onChange={(e) => set("code", e.target.value.toUpperCase())}
                  placeholder="EDU 101"
                  maxLength={20}
                />
                <FormHelperText fontSize="xs">Optional</FormHelperText>
              </FormControl>
              <FormControl isInvalid={!!titleError} flex="1">
                <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
                  Course title
                </FormLabel>
                <Input
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="Foundations of Education"
                  maxLength={120}
                />
                <FormErrorMessage>{titleError}</FormErrorMessage>
              </FormControl>
            </Flex>
            <FormControl>
              <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
                Description
              </FormLabel>
              <Textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="What will students learn in this course?"
                rows={4}
                maxLength={2000}
              />
              <FormHelperText fontSize="xs">Students see this before they join.</FormHelperText>
            </FormControl>
          </Stack>
        </Section>

        <Section title="Cover image" hint="Optional. A wide image works best (about 1200 × 600). Without one, we use a coloured card with your course code.">
          <Box borderRadius="xl" overflow="hidden" border="1px solid" borderColor="ink.100" maxW="480px">
            <CourseCover title={form.title || "New course"} code={form.code} coverUrl={form.coverUrl} h="200px" />
          </Box>
          <Flex gap="3" mt="4">
            <Button
              variant="soft"
              leftIcon={<Icon as={HiOutlinePhoto} />}
              onClick={() => fileRef.current?.click()}
              isLoading={uploading}
              loadingText="Uploading"
            >
              {form.coverUrl ? "Change image" : "Upload image"}
            </Button>
            {form.coverUrl && (
              <Button variant="ghost" color="ink.600" leftIcon={<HiOutlineTrash />} onClick={() => setForm((f) => ({ ...f, coverUrl: "", coverSize: 0 }))}>
                Remove
              </Button>
            )}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onPickCover} />
          </Flex>
        </Section>

        <Section
          title="Matric number"
          hint="Every student gives their full name and email when they join. Choose whether to also ask for a matric number."
        >
          <MatricModePicker value={form.matricNumber} onChange={(v) => set("matricNumber", v)} />
        </Section>
      </Stack>

      <Flex justify="flex-end" gap="3" mt="8">
        <Button as={Link} to={isEdit ? coursePageUrl(id as string) : coursesPagePath} variant="ghost">
          Cancel
        </Button>
        <Button type="submit" colorScheme="brand" isLoading={saving} loadingText="Saving" isDisabled={uploading} px="8">
          {isEdit ? "Save changes" : "Create course"}
        </Button>
      </Flex>
    </Box>
  );
};

export default CourseFormPage;
