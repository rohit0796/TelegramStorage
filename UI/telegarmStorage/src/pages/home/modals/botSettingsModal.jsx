import { Button, Form, Input, Modal } from "antd";
import { ClusterOutlined, SettingOutlined, TeamOutlined } from "@ant-design/icons";
import React, { useState } from "react";
import { isMobile } from "react-device-detect";
import { showErrorMessage, showSuccessMessage } from "../../../services/common";
import { getBotSettings, updateBotSettings } from "../../../services/user";

const BotSettingsModal = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form] = Form.useForm();

    const showModal = async () => {
        try {
            setLoading(true);
            setIsModalOpen(true);
            const settings = await getBotSettings();
            form.setFieldsValue({
                botToken: settings?.botToken || "",
                chatId: settings?.chatId || "",
            });
        } catch (e) {
            showErrorMessage("Settings Error", "Unable to load bot settings.");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            setSaving(true);
            await updateBotSettings(values.botToken, values.chatId);
            showSuccessMessage("Bot settings updated successfully.");
            window.alert("Bot settings updated successfully.");
            setIsModalOpen(false);
        } catch (e) {
            if (e?.errorFields) {
                return;
            }
            showErrorMessage("Settings Error", e?.message || "Unable to update bot settings.");
            window.alert(e?.message || "Unable to update bot settings.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <Button type="default" onClick={showModal}>
                <SettingOutlined />
                {!isMobile && " Bot Settings"}
            </Button>
            <Modal
                title="Bot Settings"
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                destroyOnClose
                centered
                className="pro-modal"
                width={isMobile ? "94vw" : "560px"}
                footer={[
                    <Button key="done" onClick={() => setIsModalOpen(false)}>
                        Done
                    </Button>,
                    <Button key="save" type="primary" loading={saving} onClick={handleSave}>
                        Save
                    </Button>,
                ]}
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        label="Telegram Bot Token"
                        name="botToken"
                        rules={[
                            { required: true, message: "Please enter Telegram Bot Token." },
                        ]}
                    >
                        <Input
                            prefix={<ClusterOutlined />}
                            placeholder="123456789:ABCDEF..."
                            disabled={loading || saving}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Chat ID"
                        name="chatId"
                        rules={[{ required: true, message: "Please enter Chat ID." }]}
                    >
                        <Input
                            prefix={<TeamOutlined />}
                            placeholder="-1001234567890"
                            disabled={loading || saving}
                        />
                    </Form.Item>
                    <p style={{ marginBottom: 0, color: "#5e6b84" }}>
                        After saving, all new uploads will use this bot/chat immediately.
                    </p>
                    <p style={{ marginTop: 8, marginBottom: 0, color: "#5e6b84" }}>
                        Quick steps: create bot in BotFather, add bot to your target chat, then paste Bot Token and Chat ID here.
                    </p>
                </Form>
            </Modal>
        </>
    );
};

export default BotSettingsModal;
