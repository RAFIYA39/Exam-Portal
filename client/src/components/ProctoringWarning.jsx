import React from 'react';
import { Modal, Typography, Alert, Button } from 'antd';

const { Title, Text } = Typography;

const ProctoringWarning = ({ 
  visible, 
  violations, 
  onDismiss,
  isAutoSubmitting = false 
}) => {
  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: '#ff4d4f' }}>⚠️</span>
          Proctoring Alert
        </div>
      }
      open={visible}
      onCancel={onDismiss}
      footer={[
        <Button key="dismiss" type="primary" onClick={onDismiss} danger>
          {isAutoSubmitting ? 'Auto-submitting...' : 'I Understand'}
        </Button>
      ]}
      closable={!isAutoSubmitting}
      maskClosable={!isAutoSubmitting}
      centered
      width={450}
    >
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        {isAutoSubmitting ? (
          <>
            <Alert
              message="Exam Auto-Submitted"
              description="You have attempted to switch tabs multiple times. Your exam is being submitted automatically."
              type="error"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            <Title level={4} style={{ color: '#ff4d4f', margin: '16px 0' }}>
              Tab Switching Not Allowed
            </Title>
            <Text>
              You attempted to switch tabs {violations} times. This violates exam rules.
            </Text>
          </>
        ) : (
          <>
            <Alert
              message="Tab Switching Blocked"
              description="Switching tabs or windows during the exam is strictly prohibited."
              type="warning"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            <Title level={4} style={{ color: '#faad14', margin: '16px 0' }}>
              Warning: Stay on This Page
            </Title>
            <Text>
              Tab switching has been blocked. If you attempt to switch tabs again, your exam will be auto-submitted immediately.
            </Text>
          </>
        )}
        
        <div style={{ marginTop: '24px', padding: '16px', backgroundColor: '#f6f6f6', borderRadius: '6px' }}>
          <Text strong style={{ display: 'block', marginBottom: '8px' }}>
            Prohibited Actions:
          </Text>
          <ul style={{ textAlign: 'left', margin: 0, paddingLeft: '20px' }}>
            <li>Switching to another tab or window</li>
            <li>Opening developer tools (F12, Ctrl+Shift+I)</li>
            <li>Right-clicking on the page</li>
            <li>Viewing page source (Ctrl+U)</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
};

export default ProctoringWarning;
