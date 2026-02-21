import { getDownloadURL } from "../../services/file";
import { Button, Image, Modal, Skeleton } from "antd";
import { getFileSize, history, shortenFileName } from "../../services/common";
import { isMobile } from "react-device-detect";
import FileMask from "./fileMask";
import { useParams } from "react-router-dom";
import React, { useEffect, useRef, useState } from "react";
import { DeleteOutlined, DownloadOutlined } from "@ant-design/icons";

const LONG_PRESS_MS = 450;

function File({ fileName, onDownload, onDelete, thumbnail, file }) {
    const [icon, setIcon] = useState("");
    const [loading, setLoading] = useState(true);
    const [openPreview, setOpenPreview] = useState(false);
    const [isImage, setIsImage] = useState(false);
    const [hdImage, setHdImage] = useState("");
    const [actionSheetOpen, setActionSheetOpen] = useState(false);
    const params = useParams();
    const pressTimerRef = useRef(null);
    const longPressTriggeredRef = useRef(false);
    const suppressNextTapRef = useRef(false);

    const handlePreviewClick = () => {
        const hdFileId = file?.content?.file_id;
        if (!hdImage && hdFileId) {
            getDownloadURL(hdFileId)
                .then((image) => {
                    setHdImage(image.url);
                });
        }
        setOpenPreview(true);
    };

    const clearPressTimer = () => {
        if (pressTimerRef.current) {
            clearTimeout(pressTimerRef.current);
            pressTimerRef.current = null;
        }
    };

    const handleTouchStart = () => {
        if (!isMobile) return;
        longPressTriggeredRef.current = false;
        clearPressTimer();
        pressTimerRef.current = setTimeout(() => {
            longPressTriggeredRef.current = true;
            suppressNextTapRef.current = true;
            setActionSheetOpen(true);
        }, LONG_PRESS_MS);
    };

    const handleTouchEnd = () => {
        clearPressTimer();
    };

    const handleTouchMove = () => {
        clearPressTimer();
    };

    const handleMobileTap = () => {
        if (!isMobile) return;
        if (suppressNextTapRef.current || actionSheetOpen) {
            suppressNextTapRef.current = false;
            return;
        }
        if (longPressTriggeredRef.current) {
            longPressTriggeredRef.current = false;
            return;
        }
        if (isImage) {
            handlePreviewClick();
            return;
        }
        onDownload?.();
    };

    const handleDeleteFromSheet = () => {
        suppressNextTapRef.current = true;
        setActionSheetOpen(false);
        onDelete?.();
    };

    const handleDownloadFromSheet = () => {
        suppressNextTapRef.current = true;
        setActionSheetOpen(false);
        onDownload?.();
    };

    useEffect(() => {
        if (file?.content?.mime_type?.includes("image")) {
            setIsImage(true);
        }
        if (thumbnail) {
            getDownloadURL(thumbnail)
                .then((image) => {
                    setIcon(image.url);
                })
                .finally(() => {
                    setLoading(false);
                });
        } else {
            setLoading(false);
        }
    }, [file, thumbnail]);

    useEffect(() => {
        setTimeout(() => {
            if (history.location.hash !== "#preview") {
                setOpenPreview(false);
            }
        });
    }, [params]);

    useEffect(() => {
        if (openPreview) {
            history.push(
                history.location.pathname +
                history.location.search +
                "#preview"
            );
        }
    }, [openPreview]);

    return (
        <span
            className={isMobile ? "file file-mobile" : "file"}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchMove={handleTouchMove}
            onClick={handleMobileTap}
        >
            <div>
                {loading ? (
                    <Skeleton.Image
                        className={
                            isMobile ? "imageSkeleton imageSkeleton-mobile" : "imageSkeleton"
                        }
                        active
                    />
                ) : (
                    <Image
                        src={hdImage || icon || "fileIcon.png"}
                        height={200}
                        alt="thumbnail"
                        preview={{
                            bodyStyle: { backgroundColor: "black" },
                            mask: isMobile ? null : (
                                <FileMask
                                    onPreview={icon && isImage && handlePreviewClick}
                                    onDownload={onDownload}
                                    onDelete={onDelete}
                                    fileSize={getFileSize(file?.content?.file_size)}
                                />
                            ),
                            visible: openPreview,
                            onVisibleChange(value) {
                                if (!value) {
                                    setOpenPreview(false);
                                    history.back();
                                }
                            },
                        }}
                    />
                )}
            </div>
            <p>{shortenFileName(fileName, "file", isMobile ? 12 : 20)}</p>

            {isMobile && (
                <Modal
                    title={shortenFileName(fileName, "file", 28)}
                    open={actionSheetOpen}
                    onCancel={() => {
                        suppressNextTapRef.current = true;
                        setActionSheetOpen(false);
                    }}
                    footer={[
                        <Button
                            key="download"
                            type="primary"
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                handleDownloadFromSheet();
                            }}
                        >
                            <DownloadOutlined /> Download
                        </Button>,
                        <Button
                            key="delete"
                            danger
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                handleDeleteFromSheet();
                            }}
                        >
                            <DeleteOutlined /> Delete
                        </Button>,
                    ]}
                    centered
                    className="pro-modal"
                    width={"92vw"}
                >
                    <p style={{ marginBottom: 0, color: "#5e6b84" }}>
                        Long-press any photo to open quick actions.
                    </p>
                </Modal>
            )}
        </span>
    );
}

export default File;
