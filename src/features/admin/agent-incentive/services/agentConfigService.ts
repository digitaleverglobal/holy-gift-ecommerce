import mongoose from "mongoose";
import { AgentConfigModel } from "../schema/agentConfig.schema";
import { IAgentConfig, AgentType } from "../types/agent.types";

/**
 * Create agent configuration
 */
export async function createAgentConfig(
  configData: Partial<IAgentConfig>,
): Promise<IAgentConfig> {
  try {
    const newConfig = await AgentConfigModel.create(configData);
    return newConfig;
  } catch (error) {
    throw new Error(`Failed to create agent config: ${error}`);
  }
}

/**
 * Update agent configuration
 */
export async function updateAgentConfig(
  configId: mongoose.Types.ObjectId | string,
  configData: Partial<IAgentConfig>,
): Promise<IAgentConfig | null> {
  try {
    const config = await AgentConfigModel.findByIdAndUpdate(
      configId,
      configData,
      { new: true, runValidators: true },
    );
    return config;
  } catch (error) {
    throw new Error(`Failed to update agent config: ${error}`);
  }
}

/**
 * Get agent configuration by ID
 */
export async function getAgentConfigById(
  configId: mongoose.Types.ObjectId | string,
): Promise<IAgentConfig | null> {
  try {
    const config = await AgentConfigModel.findById(configId);
    return config;
  } catch (error) {
    throw new Error(`Failed to fetch agent config: ${error}`);
  }
}

/**
 * Get all agent configurations
 */
export async function getAllAgentConfigs(filters?: {
  agent_type?: AgentType;
  status?: "active" | "inactive";
}): Promise<IAgentConfig[]> {
  try {
    const query: any = {};

    if (filters?.agent_type) {
      query.agent_type = filters.agent_type;
    }

    if (filters?.status) {
      query.status = filters.status;
    }

    const configs = await AgentConfigModel.find(query).sort({ createdAt: -1 });

    return configs;
  } catch (error) {
    throw new Error(`Failed to fetch agent configs: ${error}`);
  }
}

/**
 * Delete agent configuration
 */
export async function deleteAgentConfig(
  configId: mongoose.Types.ObjectId | string,
): Promise<boolean> {
  try {
    const result = await AgentConfigModel.findByIdAndDelete(configId);
    return result !== null;
  } catch (error) {
    throw new Error(`Failed to delete agent config: ${error}`);
  }
}

/**
 * Update agent configuration status
 */
export async function updateAgentConfigStatus(
  configId: mongoose.Types.ObjectId | string,
  status: "active" | "inactive",
): Promise<IAgentConfig | null> {
  try {
    const config = await AgentConfigModel.findByIdAndUpdate(
      configId,
      { status },
      { new: true },
    );

    return config;
  } catch (error) {
    throw new Error(`Failed to update agent config status: ${error}`);
  }
}

/**
 * Get active configurations by agent type
 */
export async function getActiveConfigsByType(
  agentType: AgentType,
): Promise<IAgentConfig[]> {
  try {
    const configs = await AgentConfigModel.find({
      agent_type: agentType,
      status: "active",
    }).sort({ createdAt: -1 });
    return configs;
  } catch (error) {
    throw new Error(`Failed to fetch active configs: ${error}`);
  }
}

/**
 * Get default active configuration by agent type (first active config)
 */
export async function getDefaultConfigByType(
  agentType: AgentType,
): Promise<IAgentConfig | null> {
  try {
    const config = await AgentConfigModel.findOne({
      agent_type: agentType,
      status: "active",
    }).sort({ createdAt: 1 }); // Get oldest active config as default
    return config;
  } catch (error) {
    throw new Error(`Failed to fetch default config: ${error}`);
  }
}
