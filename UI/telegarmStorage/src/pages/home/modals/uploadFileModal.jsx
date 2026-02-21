import { Button, Modal } from "antd";
import React, { useState } from "react";
import { UploadOutlined } from "@ant-design/icons";
import { useSearchParams } from "react-router-dom";
import Uploader from "../../../components/uploader/uploader";
import { isMobile } from "react-device-detect";


const UploadFile = ({ updateList }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchParams] = useSearchParams();

    const showModal = () => {
        setIsModalOpen(true);
    };

    const handleCancel = () => {
        setIsModalOpen(false);
    };

    return (
        <>
            <Button type="primary" onClick={showModal}>
                <UploadOutlined />
                {!isMobile && " Upload Files"}
            </Button>
            <Modal
                title="Upload photos/videos (max 100MB each)"
                open={isModalOpen}
                onCancel={handleCancel}
                destroyOnClose
                centered
                className="pro-modal"
                footer={[
                    <Button key="done" type="primary" onClick={handleCancel}>
                        Done
                    </Button>,
                ]}
                width={isMobile ? "94vw" : "70vw"}
            >
                <Uploader
                    path={searchParams.get("path") || "/root"}
                    done={updateList}
                />
            </Modal>
        </>
    );
};

export default UploadFile;
