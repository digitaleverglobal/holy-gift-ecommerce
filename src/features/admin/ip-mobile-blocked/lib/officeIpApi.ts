import type {
  OfficeIpFilters,
  OfficeIpApiResponse,
  CreateOfficeIpForm,
  UpdateOfficeIpForm,
  OfficeIpTableData,
} from "../types/officeIpTypes";

class OfficeIpApi {
  private baseUrl = "/api/admin/office-ip";

  async getAll(filters: OfficeIpFilters = {}): Promise<OfficeIpApiResponse> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });

    const url = params.toString()
      ? `${this.baseUrl}?${params.toString()}`
      : this.baseUrl;

    const response = await fetch(url);
    return response.json();
  }

  async getById(id: string): Promise<{
    success: boolean;
    data?: OfficeIpTableData;
    message?: string;
  }> {
    const response = await fetch(`${this.baseUrl}/${id}`);
    return response.json();
  }

  async create(data: CreateOfficeIpForm): Promise<{
    success: boolean;
    data?: OfficeIpTableData;
    message?: string;
  }> {
    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async update(
    id: string,
    data: UpdateOfficeIpForm
  ): Promise<{
    success: boolean;
    data?: OfficeIpTableData;
    message?: string;
  }> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async delete(id: string): Promise<{
    success: boolean;
    data?: { id: string };
    message?: string;
  }> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: "DELETE",
    });
    return response.json();
  }
}

export const officeIpApi = new OfficeIpApi();
