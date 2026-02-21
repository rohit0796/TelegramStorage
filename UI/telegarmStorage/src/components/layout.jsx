import { Button, Layout, Skeleton, Tooltip } from "antd";
import { Content, Header } from "antd/lib/layout/layout";
import React from "react";
import Navigator from "./navigator";
import { PoweroffOutlined } from "@ant-design/icons";
import { history } from "../services/common";
import { isMobile } from "react-device-detect";
import "./components.css";

const LayoutComponent = ({
    actions,
    children,
    path,
    loading,
}) => {
    const handleLogout = () => {
        localStorage.removeItem("accessToken");
        history.push("/login");
    };

    return (
        <Layout className="layout">
            <Header className="app-header">
                <div className="header-inner">
                    <div className="header-title">Telegram Storage</div>
                    <div className="logout-btn">
                        <Tooltip title="Logout">
                            <Button
                                onClick={handleLogout}
                                danger
                                type="primary"
                                shape="circle"
                                icon={<PoweroffOutlined />}
                            />
                        </Tooltip>
                    </div>
                    <div style={{ clear: "both" }} />
                </div>
            </Header>

            <Content className={isMobile ? "app-content app-content-mobile" : "app-content"}>
                <Navigator path={path || "/root"} />
                {actions}
                <div className="page-body">
                    {loading ? <Skeleton active style={{ marginTop: 20 }} /> : children}
                </div>
            </Content>

        </Layout>
    );
};

export default LayoutComponent;
