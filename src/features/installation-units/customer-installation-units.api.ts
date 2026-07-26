import { unwrapApiData } from "@/lib/axios";
import { customerApi } from "@/lib/customer-api";
import type {
  CustomerInstallationUnit,
  UploadInstallationUnitCreativePayload,
} from "@/types/booking";

export async function listCustomerBookingInstallationUnits(
  bookingRequestId: string,
) {
  const response = await customerApi.get<
    CustomerInstallationUnit[] | { data: CustomerInstallationUnit[] }
  >(`/customer/bookings/${bookingRequestId}/installation-units`);

  return unwrapApiData<CustomerInstallationUnit[]>(response);
}

export async function uploadCustomerInstallationUnitCreative({
  installationUnitId,
  creativeImage,
  creativeFile,
  customerNotes,
}: UploadInstallationUnitCreativePayload) {
  const formData = new FormData();

  if (creativeImage) {
    formData.append("creativeImage", creativeImage);
  }

  if (creativeFile) {
    formData.append("creativeFile", creativeFile);
  }

  if (customerNotes?.trim()) {
    formData.append("customerNotes", customerNotes.trim());
  }

  const response = await customerApi.post<
    CustomerInstallationUnit | { data: CustomerInstallationUnit }
  >(
    `/customer/installation-units/${installationUnitId}/creative/upload`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<CustomerInstallationUnit>(response);
}
