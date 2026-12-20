import React, { ChangeEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Text,
  Input,
  Textarea,
  Stack,
  Button,
  Image,
  Flex,
  FormControl,
  FormLabel,
  FormErrorMessage,
  FormHelperText,
  Select,
  useToast,
} from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { COURSES_KEY, getMyCourses } from "src/api-endpoints/courses";
import { newCoursePagePath } from "src/data/pageUrl";
import { Formik } from "formik";

import { colors } from "src/data/colors";
import dummyImg from "src/assets/images/avatar.jpg";
import { saveToDrafts, updateDraft } from "src/api-endpoints/lessons";
import { CreateLessonFormStepsType } from "src/types";
import { draftsPagePath } from "src/data/pageUrl";
import {
  deletedFile,
  FileUploadResponseStatus,
  renameForUpload,
  uploadFile,
} from "src/utils/file-upload";

import { createLessonValidationSchema } from "../validation";
import { btnStyles } from "../data";
import {
  CreateLessonFormContext,
  CreateLessonFormDefaultValues,
} from "../context/CreateLessonFormContext";
import OverlayLoader from "src/components/OverlayLoader";
import { clearFileUrl, setFileUrl } from "src/utils/constant";

interface LessonFormInfoState {
  mediaFile: string;
  loading: boolean;
  loadingType: "draft" | "thumbnail" | null;
}

const LessonFormInfo: React.FC = () => {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const toast = useToast();

  const {
    canUpdate,
    draft_id,
    template,
    form_info,
    updateCreateLessonFormValues,
  } = React.useContext(CreateLessonFormContext);

  const initialState: LessonFormInfoState = {
    mediaFile: form_info.thumbnailUrl || "",
    loading: false,
    loadingType: null,
  };

  const [state, setState] = useState(initialState);
  const courses = useQuery({ queryKey: COURSES_KEY, queryFn: getMyCourses });

  const handleStateUpdate = (newState: Partial<LessonFormInfoState>) =>
    setState((state) => ({ ...state, ...newState }));

  const handleFileChange = async (
    e: ChangeEvent<HTMLInputElement>,
    cb: (fileUrl: string, fileSize: number) => void
  ) => {
    handleStateUpdate({ loading: true, loadingType: "thumbnail" });
    e.preventDefault();
    try {
      if (!e.currentTarget.files) return;

      const file = e.currentTarget.files[0];
      // A unique key per upload. Two lessons whose thumbnails were both called
      // "cover.png" shared one object, so deleting either lesson's thumbnail
      // broke the other lesson's card.
      const res = await uploadFile(renameForUpload(file, "thumb"));

      if (!res || !res.data || res.status !== FileUploadResponseStatus.Success)
        throw new Error("Unable to fetch data");

      if (res.status === FileUploadResponseStatus.Success) {
        handleStateUpdate({ loading: false, loadingType: null });
        cb(res.data.url, res.data.size);
        handleStateUpdate({ mediaFile: res.data.url });
        setFileUrl("thumbnail_url", res.data.url);
      }
    } catch (error: any) {
      handleStateUpdate({ loading: false, loadingType: null });
      toast({
        title: error.message ?? error.response ?? "Something went wrong",
        description: "Try again later",
        status: "error",
        duration: 3000,
        position: "top-right",
      });
    }
  };

  const handleDeleteFile = async (cb: (res: boolean) => void) => {
    handleStateUpdate({ loading: true, loadingType: "thumbnail" });
    try {
      const res = await deletedFile(state.mediaFile);

      if (!res || res.status !== FileUploadResponseStatus.Success)
        throw new Error("Unable to delete file");

      if (res.status === FileUploadResponseStatus.Success) {
        handleStateUpdate({ loading: false, loadingType: null });
        clearFileUrl("thumbnail_url");
        return cb(!!res);
      }
    } catch (error) {
      handleStateUpdate({ loading: false, loadingType: null });
      toast({
        title: "Something went wrong",
        description: "Try again later",
        status: "error",
        duration: 3000,
        position: "top-right",
      });
    }
  };

  const handleNext = (values: CreateLessonFormDefaultValues["form_info"]) => {
    updateCreateLessonFormValues({
      form_info: {
        ...values,
      },
      activeStep: CreateLessonFormStepsType.Content,
    });
  };

  const handleDraft = async (
    values: CreateLessonFormDefaultValues["form_info"]
  ) => {
    handleStateUpdate({ loading: true, loadingType: "draft" });
    try {
      const formData = {
        ...values,
        about: values.description,
        template,
      };

      const draftAction = () =>
        draft_id ? updateDraft(draft_id, formData) : saveToDrafts(formData);

      const res = await draftAction();

      if (!res) throw new Error("Unable to save draft");

      handleStateUpdate({ loading: false, loadingType: null });
      clearFileUrl("thumbnail_url");
      navigate(draftsPagePath);
    } catch (error: any) {
      handleStateUpdate({ loading: false, loadingType: null });
      toast({
        title: error.message ?? error.response ?? "Something went wrong",
        status: "error",
        duration: 3000,
        position: "top-right",
      });
    }
  };

  return (
    <>
      <OverlayLoader
        loading={state.loading && state.loadingType === "draft"}
        description="proccessing draft"
      />

      <Text fontSize="32px" fontWeight="500" textColor="black.100" mb={2}>
        Create your lessons
      </Text>

      <Text fontSize="20px" mb="8px" color="#6D6F71">
        Lesson thumbnail
      </Text>

      <Formik
        initialValues={form_info}
        onSubmit={handleNext}
        validationSchema={createLessonValidationSchema}
        validateOnMount={true}
      >
        {({
          values,
          touched,
          errors,
          isSubmitting,
          // isValid,
          handleBlur,
          handleChange,
          handleSubmit,
          setFieldValue,
        }) => (
          <form onSubmit={handleSubmit} autoComplete="off">
            <Flex
              gap="16px"
              mb="24px"
              flexDir={{
                base: "column",
                md: "row",
              }}
            >
              <Box
                w={"250px"}
                h={"170px"}
                borderRadius={"0.2rem"}
                overflow="hidden"
              >
                <Image
                  src={state.mediaFile || dummyImg}
                  alt="Klosanow"
                  w="100%"
                  h="100%"
                />
              </Box>

              <Box>
                <Flex gap={1}>
                  <Text>Important guidelines: </Text>
                  <Text fontWeight={600} color={colors.primary[70]}>
                    700x430 pixels
                  </Text>
                </Flex>
                <Flex gap={1}>
                  <Text>File support: </Text>
                  <Text fontWeight={600} color={colors.primary[70]}>
                    Jpg, jpeg or png
                  </Text>
                </Flex>
                <Box w={"190px"} mt={"2rem"}>
                  <Button
                    colorScheme="purple"
                    variant="outline"
                    w={"full"}
                    h={"50px"}
                    _hover={{ color: "none" }}
                    isLoading={
                      state.loading && state.loadingType === "thumbnail"
                    }
                    type="button"
                    onClick={() =>
                      state.mediaFile
                        ? handleDeleteFile((res) => {
                            if (res) {
                              handleStateUpdate({
                                mediaFile: "",
                              });
                              setFieldValue("thumbnailUrl", "");
                              setFieldValue("thumbnailSize", "");
                            }
                          })
                        : inputRef.current?.click()
                    }
                  >
                    {state.mediaFile ? "Delete" : "Upload"} image
                    <Input
                      type="file"
                      name="thumbnailUrl"
                      accept="image/*"
                      ref={inputRef}
                      hidden
                      onChange={(e) => {
                        handleFileChange(e, (file, size) => {
                          setFieldValue("thumbnailUrl", file);
                          setFieldValue("thumbnailSize", size);
                        });
                      }}
                    />
                  </Button>
                </Box>
              </Box>
            </Flex>

            <Stack spacing={4}>
              <FormControl>
                <FormLabel {...labelStyles}>Course</FormLabel>
                <Select
                  name="course"
                  value={values.course}
                  onChange={handleChange}
                  fontSize="16px"
                  focusBorderColor={colors.primary[5]}
                  isDisabled={courses.isLoading}
                >
                  <option value="">No course (keep in My lessons)</option>
                  {(courses.data ?? []).map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.code ? `${c.code} · ${c.title}` : c.title}
                    </option>
                  ))}
                </Select>
                <FormHelperText fontSize="14px">
                  {values.course
                    ? "Students in this course will see the lesson as soon as you publish it."
                    : courses.data?.length
                    ? "Pick a course so its students can see this lesson."
                    : null}
                  {!courses.isLoading && !courses.data?.length && (
                    <>
                      You don't have any courses yet.{" "}
                      <Text
                        as={RouterLink}
                        to={newCoursePagePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        color={colors.primary[50]}
                        fontWeight={600}
                      >
                        Create a course (opens in a new tab)
                      </Text>
                    </>
                  )}
                </FormHelperText>
              </FormControl>

              <FormControl isInvalid={touched.title && !!errors.title}>
                <FormLabel {...labelStyles}>Lesson title</FormLabel>
                <Input
                  id="title"
                  placeholder="Lesson Title"
                  name="title"
                  fontSize="16px"
                  focusBorderColor={colors.primary[5]}
                  value={values.title}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <FormErrorMessage>{errors.title}</FormErrorMessage>
              </FormControl>

              <FormControl
                isInvalid={touched.description && !!errors.description}
              >
                <FormLabel {...labelStyles}>Description</FormLabel>
                <Textarea
                  placeholder="Tell us about your lesson"
                  fontSize="16px"
                  focusBorderColor={colors.primary[5]}
                  id="description"
                  name="description"
                  value={values.description}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <FormErrorMessage>{errors.description}</FormErrorMessage>
              </FormControl>

              <FormControl
                isInvalid={touched.tutor_name && !!errors.tutor_name}
              >
                <FormLabel {...labelStyles}>Tutors name</FormLabel>
                <Input
                  fontSize="16px"
                  focusBorderColor={colors.primary[5]}
                  id="tutor_name"
                  name="tutor_name"
                  value={values.tutor_name}
                  onBlur={handleBlur}
                  onChange={handleChange}
                  disabled={!canUpdate}
                />
                <FormErrorMessage>{errors.tutor_name}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={touched.tutor_bio && !!errors.tutor_bio}>
                <FormLabel {...labelStyles}>Tutors bio</FormLabel>
                <Textarea
                  fontSize="16px"
                  focusBorderColor={colors.primary[5]}
                  id="tutor_bio"
                  name="tutor_bio"
                  onBlur={handleBlur}
                  value={values.tutor_bio}
                  onChange={handleChange}
                  placeholder="Tell us about you"
                  disabled={!canUpdate}
                />
                <FormErrorMessage>{errors.tutor_bio}</FormErrorMessage>
              </FormControl>

              <Text
                as="button"
                type="button"
                color={colors.primary[50]}
                onClick={() =>
                  updateCreateLessonFormValues({ canUpdate: !canUpdate })
                }
                w="max-content"
                fontSize="14px"
              >
                Update Bio
              </Text>
            </Stack>

            <Flex
              align="center"
              mt="40px"
              gap="24px"
              justifyContent="space-between"
              flexDir={{
                base: "column",
                md: "row",
              }}
            >
              <Button
                {...btnStyles()}
                _hover={{ color: "none" }}
                onClick={() => handleDraft(values)}
                type="button"
                isLoading={state.loading && state.loadingType === "draft"}
              >
                Save to drafts
              </Button>

              <Flex
                gap="16px 24px"
                w={{
                  base: "100%",
                  md: "max-content",
                }}
                flexDir={{
                  base: "column",
                  md: "row",
                }}
              >
                <Button
                  {...btnStyles()}
                  type="button"
                  _hover={{ color: "none" }}
                  onClick={() =>
                    updateCreateLessonFormValues({
                      activeStep: CreateLessonFormStepsType.Template,
                    })
                  }
                >
                  Back
                </Button>

                <Button
                  {...btnStyles()}
                  bg={colors.primary[50]}
                  color={colors.neutral[10]}
                  isDisabled={
                    !values.title || !values.description || !values.thumbnailUrl
                  }
                  _hover={{ opacity: 0.9 }}
                  isLoading={isSubmitting}
                  type="submit"
                  _disabled={{
                    bg: "#E5DEFD",
                    borderColor: "#E5DEFD",
                    cursor: "not-allowed",
                  }}
                >
                  Next
                </Button>
              </Flex>
            </Flex>
          </form>
        )}
      </Formik>
    </>
  );
};

export default LessonFormInfo;

const labelStyles = {
  mb: "8px",
  color: "#6D6F71",
  fontSize: "20px",
};
