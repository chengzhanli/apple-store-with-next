import axios, { AxiosResponse } from "axios";
import { AppleApiResponse, AddressLookupResponse, StoreInfo } from "../types";

/**
 * 苹果官方 API 服务类
 * 负责与苹果官网交互，获取店铺信息和产品可用性
 */
export class AppleApiService {
  private static readonly BASE_URL = "https://www.apple.com.cn";
  private static readonly TIMEOUT = 10000;

  // 模拟浏览器请求头
  private static readonly HEADERS = {
    "sec-ch-ua":
      '"Google Chrome";v="93", " Not;A Brand";v="99", "Chromium";v="93"',
    Referer: "https://www.apple.com.cn/store",
    DNT: "1",
    "sec-ch-ua-mobile": "?0",
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/93.0.4577.82 Safari/537.36",
    "sec-ch-ua-platform": '"macOS"',
  };

  /**
   * 获取地址信息
   * @param params 查询参数
   * @returns 地址查询响应
   */
  static async getAddressLookup(
    params: Record<string, string> = {}
  ): Promise<AddressLookupResponse> {
    try {
      const response: AxiosResponse<AddressLookupResponse> = await axios.get(
        `${this.BASE_URL}/shop/address-lookup`,
        {
          headers: this.HEADERS,
          params,
          timeout: this.TIMEOUT,
        }
      );
      return response.data;
    } catch (error) {
      throw new Error(`获取地址信息失败：${error}`);
    }
  }

  /**
   * 获取商店履约信息（产品可用性）
   * @param params 查询参数
   * @returns 店铺信息响应
   */
  static async getFulfillmentMessages(
    params: Record<string, any>
  ): Promise<StoreInfo[]> {
    try {
      const response: AxiosResponse<AppleApiResponse> = await axios.get(
        `${this.BASE_URL}/shop/fulfillment-messages`,
        {
          headers: this.HEADERS,
          params: {
            ...params,
            _: Date.now(), // 添加时间戳防止缓存
          },
          timeout: this.TIMEOUT,
        }
      );

      return response.data.body.content.pickupMessage.stores;
    } catch (error) {
      throw new Error(`获取店铺信息失败：${error}`);
    }
  }

  /**
   * 检查产品在店铺的可用性
   * @param location 地址
   * @param productCodes 产品代码列表
   * @returns 店铺信息列表
   */
  static async checkProductAvailability(
    location: string,
    productCodes: string[]
  ): Promise<StoreInfo[]> {
    const params: Record<string, any> = {
      location,
      mt: "regular",
    };

    // 添加产品代码参数
    productCodes.forEach((code, index) => {
      params[`parts.${index}`] = code;
    });

    return this.getFulfillmentMessages(params);
  }
}
