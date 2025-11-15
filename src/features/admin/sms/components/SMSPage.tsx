import React from "react";
import { updateSMSConfigSchema } from "../validations/smsConfig.validation";
import z from "zod";
import SMSConfigForm from "./SMSConfigForm";
import CreateSmsTemplateForm from "./CreateSmsTemplateForm";
import SMSBalanceCard from "./SMSBalanceCard";
import { ISmsTemplate } from "../types/smsTemplate.types";
import SmsTemplateList from "./SmsTemplateList";
type SMSConfigFormValues = z.infer<typeof updateSMSConfigSchema>;
interface SMSPageProps {
  initialConfig: SMSConfigFormValues;
  smsTemplates?: ISmsTemplate[];
}
const SMSPage = ({ initialConfig, smsTemplates }: SMSPageProps) => {
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2  mb-4 bg-white/60 border  rounded-2xl">
        <div className="col-span-1  border-r border-gray-300">
          <SMSConfigForm initialConfig={initialConfig} />
        </div>
        <div className="col-span-1">
          <SMSBalanceCard />
          {/* <CreateSmsTemplateForm /> */}
        </div>
      </div>
      <SmsTemplateList templates={smsTemplates ?? []} />
    </div>
  );
};

export default SMSPage;
