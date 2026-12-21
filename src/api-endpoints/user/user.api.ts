import { getToken } from "src/utils/constant";
import { AxiosInstance as Axios } from "../../utils/axios";
import { SingleUserResponse, UpdateUserRequest } from "./user.interface";
import { userRoute } from "src/data/apiUrl";

export const getSingleUser = async (
  userId: string,
  bearerToken: string
): Promise<SingleUserResponse> => {
  const { data } = await Axios.get(`/${userRoute}/${userId}`, {
    headers: {
      Authorization: "Bearer " + bearerToken,
    },
  });

  return data;
};

export const postUser = async (
  values: UpdateUserRequest,
  userId: string | null,
  bearerToken?: string | null
) => {
  const token = bearerToken || getToken();
  const { data } = await Axios.put(`/${userRoute}/${userId}`, values, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return data;
};

export const switchAccountType = async (accountType: "tutor" | "student") => {
  const { data } = await Axios.patch(
    `/${userRoute}/me/account-type`,
    { accountType },
    { headers: { Authorization: `Bearer ${getToken()}` } }
  );
  return data;
};
