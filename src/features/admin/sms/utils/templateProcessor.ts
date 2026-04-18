/**
 * Template Processing Utilities
 *
 * This file contains utilities for processing SMS templates with variables,
 * including Handlebars template compilation and variable replacement.
 */

import * as Handlebars from "handlebars";
import { registerSMSHandlebarsHelpers } from "./handlebarsHelpers";
import { TemplateVariables } from "../types/smsTemplate.types";

/**
 * Template Processor Class
 */
export class TemplateProcessor {
  private static helpersRegistered = false;

  constructor() {
    this.ensureHelpersRegistered();
  }

  /**
   * Ensure Handlebars helpers are registered (only once)
   */
  private ensureHelpersRegistered(): void {
    if (!TemplateProcessor.helpersRegistered) {
      registerSMSHandlebarsHelpers();
      TemplateProcessor.helpersRegistered = true;
    }
  }

  /**
   * Process template with variables using Handlebars
   */
  processTemplate(content: string, variables: TemplateVariables = {}): string {
    try {
      // Compile the template with Handlebars
      const template = Handlebars.compile(content);

      // Prepare context with provided variables and system defaults
      const context = this.prepareTemplateContext(variables);

      // Render the template with context
      const processedContent = template(context);

      return processedContent;
    } catch (error) {
      console.error("Error processing template with Handlebars:", error);

      // Fallback to basic replacement if Handlebars fails
      return this.fallbackVariableReplacement(content, variables);
    }
  }

  /**
   * Prepare template context with system variables and user variables
   */
  private prepareTemplateContext(
    variables: TemplateVariables
  ): TemplateVariables {
    const now = new Date();

    return {
      ...variables,
      // Add default system variables if not provided
      date:
        variables.date ||
        now.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      date_and_time:
        variables.date_and_time ||
        now.toLocaleString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
      current_date:
        variables.current_date ||
        now.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      current_time:
        variables.current_time ||
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
      year: variables.year || now.getFullYear().toString(),
      month:
        variables.month || now.toLocaleDateString("en-US", { month: "long" }),
      day: variables.day || now.getDate().toString(),
    };
  }

  /**
   * Fallback method for basic variable replacement (backward compatibility)
   */
  private fallbackVariableReplacement(
    content: string,
    variables: TemplateVariables = {}
  ): string {
    let processedContent = content;

    // Prepare context with system variables
    const context = this.prepareTemplateContext(variables);

    // Basic variable replacement for backward compatibility
    Object.entries(context).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        const stringValue =
          typeof value === "object" ? JSON.stringify(value) : String(value);
        const regex1 = new RegExp(`{{${key}}}`, "g");
        const regex2 = new RegExp(`{${key}}`, "g");
        processedContent = processedContent.replace(regex1, stringValue);
        processedContent = processedContent.replace(regex2, stringValue);
      }
    });

    return processedContent;
  }

  /**
   * Extract variables from template content
   */
  extractVariables(content: string): string[] {
    const variables: Set<string> = new Set();

    // Match both {{variable}} and {variable} patterns
    const patterns = [
      /\{\{([^}]+)\}\}/g, // {{variable}}
      /\{([^}]+)\}/g, // {variable}
    ];

    patterns.forEach((pattern) => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const variable = match[1].trim();
        // Skip Handlebars helpers and conditionals
        if (
          !variable.startsWith("#") &&
          !variable.startsWith("/") &&
          !variable.includes(" ") &&
          !variable.includes("(")
        ) {
          variables.add(variable);
        }
      }
    });

    return Array.from(variables);
  }

  /**
   * Validate template syntax
   */
  validateTemplate(content: string): {
    isValid: boolean;
    error?: string;
    variables: string[];
  } {
    try {
      Handlebars.compile(content);
      const variables = this.extractVariables(content);
      return {
        isValid: true,
        variables,
      };
    } catch (error) {
      return {
        isValid: false,
        error:
          error instanceof Error ? error.message : "Invalid template syntax",
        variables: [],
      };
    }
  }

  /**
   * Generate sample template with common variables
   */
  generateSampleTemplate(
    type: "order" | "invoice" | "courier" | "general" = "general"
  ): string {
    const templates = {
      order: `Hello {{customer_name}},

Your order {{reference_no}} has been confirmed!

Order Details:
{{order_items}}

Total: {{currency invoice_paid}}
{{#if invoice_due}}Due: {{formatInvoiceDue invoice_due}}{{/if}}

Thank you for choosing {{business_name}}!
Support: {{support_number}}`,

      invoice: `Dear {{customer_name}},

Invoice: {{invoice_id}}
Reference: {{reference_no}}
Amount Paid: {{currency invoice_paid}}
{{#if invoice_due}}Amount Due: {{formatInvoiceDue invoice_due}}{{/if}}

Generated on: {{date}}

{{business_name}}
{{support_number}}`,

      courier: `Hi {{customer_name}},

Your order {{reference_no}} is being delivered by {{courier_name}}.

{{#if courier_tracking}}Track your order: {{formatTrackingLink courier_tracking}}{{/if}}
{{#if courier_invoice}}Courier Invoice: {{courier_invoice}}{{/if}}

Expected delivery: {{date}}

{{business_name}}`,

      general: `Hello {{customer_name}},

This is a message from {{business_name}}.

Reference: {{reference_no}}
Date: {{date}}

For support, contact: {{support_number}}
Email: {{email}}`,
    };

    return templates[type];
  }

  /**
   * Test template with sample data
   */
  testTemplate(
    content: string,
    customVariables: TemplateVariables = {}
  ): string {
    const sampleData: TemplateVariables = {
      customer_name: "John Doe",
      email: "john.doe@example.com",
      invoice_id: "INV-2024-001",
      reference_no: "ORD-123456",
      invoice_due: 500,
      invoice_paid: 1500,
      courier_invoice: "COU-789",
      courier_tracking: "https://track.example.com/",
      courier_name: "Express Delivery",
      order_items: [
        { name: "Premium T-Shirt", quantity: 2, price: 800 },
        { name: "Jeans", quantity: 1, price: 1200 },
      ],
      support_number: "+880-1700-000000",
      business_name: "Your Business Name",
      ...customVariables,
    };

    return this.processTemplate(content, sampleData);
  }
}

/**
 * Create a singleton instance for easy use
 */
export const templateProcessor = new TemplateProcessor();

/**
 * Convenience function for processing templates
 */
export function processTemplate(
  content: string,
  variables: TemplateVariables = {}
): string {
  return templateProcessor.processTemplate(content, variables);
}

/**
 * Convenience function for validating templates
 */
export function validateTemplate(content: string) {
  return templateProcessor.validateTemplate(content);
}

/**
 * Convenience function for testing templates
 */
export function testTemplate(
  content: string,
  customVariables: TemplateVariables = {}
): string {
  return templateProcessor.testTemplate(content, customVariables);
}
